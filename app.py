import os
import re
import json
import asyncio
from datetime import datetime, timedelta
import hashlib
import threading
from typing import Dict, List, Tuple, Any, Optional

import httpx
from fastapi import FastAPI, HTTPException, Request, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse, StreamingResponse
from pydantic import BaseModel
import google.generativeai as genai
from dotenv import load_dotenv
import bcrypt
import jwt
from supabase import create_client, Client
import redis
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session
from uuid import UUID

# Load environment variables
load_dotenv()

# API endpoints mapping
CRUSTDATA_ENDPOINTS = {
    "query": "/api/v1/query",
    "ingest": "/api/v1/ingest",
    "delete": "/api/v1/delete"
}

# Load Gemini API key
GOOGLE_API_KEY = os.getenv("GEMINI_API_KEY")
print(f"Loaded API key from environment: {'[MASKED]' + GOOGLE_API_KEY[-4:] if GOOGLE_API_KEY else 'None'}")

if not GOOGLE_API_KEY:
    raise ValueError("GEMINI_API_KEY environment variable is not set")

# Configure Gemini
try:
    genai.configure(api_key=GOOGLE_API_KEY)
    print("Configured Gemini with API key")
    model = genai.GenerativeModel("gemini-1.5-pro")
    print("Created Gemini model instance")
except Exception as e:
    print(f"Error initializing Gemini: {str(e)}")
    raise

# Initialize Redis client
redis_client = redis.Redis(
    host=os.getenv("REDIS_HOST", "localhost"),
    port=int(os.getenv("REDIS_PORT", "6379")),
    db=0,
    decode_responses=True
)

# Initialize Supabase client
supabase_url = os.getenv("NEXT_PUBLIC_SUPABASE_URL")
supabase_key = os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY")
supabase: Client = create_client(supabase_url, supabase_key)

# Initialize SQLAlchemy engine and session
DATABASE_URL = os.getenv("DATABASE_URL")
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

app = FastAPI()

# Configure CORS with specific origins
origins = [
    os.getenv("NEXT_PUBLIC_FRONTEND_URL", "http://localhost:3000"),
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variable to store documentation content
api_docs_cache = None
docs_lock = threading.Lock()

class DocsChangeHandler(FileSystemEventHandler):
    def on_modified(self, event):
        if not event.is_directory and event.src_path.endswith('.md'):
            print(f"File {event.src_path} has been modified")
            # Here you can add logic to reload the documentation

    def on_created(self, event):
        if not event.is_directory and event.src_path.endswith('.md'):
            print(f"\n=== New documentation file created: {event.src_path} ===")
            global api_docs_cache
            with docs_lock:
                api_docs_cache = fetch_documentation()
                print("Documentation cache updated")

    def on_deleted(self, event):
        if not event.is_directory and event.src_path.endswith('.md'):
            print(f"\n=== Documentation file deleted: {event.src_path} ===")
            global api_docs_cache
            with docs_lock:
                api_docs_cache = fetch_documentation()
                print("Documentation cache updated")

def setup_docs_watcher():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    docs_dir = os.path.join(base_dir, 'docs')
    
    # Create docs directory if it doesn't exist
    os.makedirs(docs_dir, exist_ok=True)
    
    event_handler = DocsChangeHandler()
    observer = Observer()
    observer.schedule(event_handler, docs_dir, recursive=True)
    observer.start()
    print(f"\n=== Started watching docs directory: {docs_dir} ===")
    return observer

# User models
class UserBase(BaseModel):
    email: str
    password: str

class UserCreate(UserBase):
    is_admin: bool = False

class UserResponse(UserBase):
    is_admin: bool
    created_at: datetime
    updated_at: datetime
    password: str = None  # Don't expose password in responses

    class Config:
        from_attributes = True

# Authentication middleware
async def get_current_user(request: Request) -> Optional[Dict]:
    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith('Bearer '):
        return None
    
    token = auth_header.split(' ')[1]
    try:
        payload = jwt.decode(token, os.getenv("JWT_SECRET_KEY"), algorithms=["HS256"])
        user = await get_user_by_email(payload.get("sub"))
        return user
    except:
        return None

# Database proxy endpoints
@app.get("/api/db/users", response_model=List[UserResponse])
async def get_users(current_user: Dict = Depends(get_current_user)):
    if not current_user or not current_user.get('is_admin'):
        raise HTTPException(status_code=403, detail="Not authorized")
    
    try:
        response = supabase.table('users').select('*').execute()
        return response.data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/db/users/{email}", response_model=UserResponse)
async def get_user(email: str, current_user: Dict = Depends(get_current_user)):
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    if not current_user.get('is_admin') and current_user.get('email') != email:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    try:
        response = supabase.table('users').select('*').eq('email', email).single().execute()
        if not response.data:
            raise HTTPException(status_code=404, detail="User not found")
        return response.data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/db/users", response_model=UserResponse)
async def create_user(user: UserCreate, current_user: Dict = Depends(get_current_user)):
    if not current_user or not current_user.get('is_admin'):
        raise HTTPException(status_code=403, detail="Not authorized")
    
    try:
        # Check if user already exists
        existing = await get_user_by_email(user.email)
        if existing:
            raise HTTPException(status_code=400, detail="Email already registered")
        
        # Hash password
        hashed_password = bcrypt.hashpw(user.password.encode(), bcrypt.gensalt()).decode()
        
        # Create user
        response = supabase.table('users').insert({
            'email': user.email,
            'password': hashed_password,
            'is_admin': user.is_admin
        }).execute()
        
        return response.data[0]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/login")
async def login(user: UserBase):
    try:
        db_user = await get_user_by_email(user.email)
        if not db_user:
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        if not bcrypt.checkpw(user.password.encode(), db_user['password'].encode()):
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        access_token = create_access_token(
            data={"sub": user.email, "is_admin": db_user['is_admin']},
            expires_delta=timedelta(hours=24)
        )
        
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "is_admin": db_user['is_admin']
        }
    except Exception as e:
        print(f"Login error: {str(e)}")  # Add logging
        raise HTTPException(status_code=401, detail="Invalid credentials")

# API function declarations
api_functions = {
    "function_declarations": [
        {
            "name": "make_api_request",
            "description": "Make an API request to a specified endpoint with given parameters",
            "parameters": {
                "type": "object",
                "properties": {
                    "endpoint": {
                        "type": "string",
                        "description": "The API endpoint to call"
                    },
                    "method": {
                        "type": "string",
                        "description": "HTTP method (GET, POST, etc.)",
                        "enum": ["GET", "POST", "PUT", "DELETE", "PATCH"]
                    },
                    "params": {
                        "type": "object",
                        "description": "Request parameters or body"
                    },
                    "headers": {
                        "type": "object",
                        "description": "Request headers"
                    }
                },
                "required": ["endpoint", "method"]
            }
        }
    ]
}

class ChatRequest(BaseModel):
    message: str
    api_key: Optional[str] = None
    crustdata_api_key: Optional[str] = None
    conversation_id: Optional[str] = None

class ConversationState:
    def __init__(self):
        self.conversations = {}
        self.lock = asyncio.Lock()
    
    async def get_history(self, conversation_id: str) -> List[Dict]:
        """Get conversation history for a given ID."""
        async with self.lock:
            return self.conversations.get(conversation_id, [])
    
    async def add_message(self, conversation_id: str, role: str, content: str):
        """Add a message to the conversation history."""
        async with self.lock:
            if conversation_id not in self.conversations:
                self.conversations[conversation_id] = []
            self.conversations[conversation_id].append({
                "role": role,
                "content": content,
                "timestamp": datetime.now().isoformat()
            })
    
    async def get_formatted_history(self, conversation_id: str, max_messages: int = 10) -> str:
        """Get formatted conversation history for the AI context."""
        messages = await self.get_history(conversation_id)
        if not messages:
            return ""
        
        # Get the last N messages
        recent_messages = messages[-max_messages:]
        formatted_history = "\nPrevious conversation:\n"
        for msg in recent_messages:
            role = "User" if msg["role"] == "user" else "Assistant"
            formatted_history += f"{role}: {msg['content']}\n"
        return formatted_history

# Initialize conversation state
conversation_state = ConversationState()

async def validate_api_request(endpoint: str, method: str, params: dict = None, headers: dict = None) -> Tuple[bool, str, List[str]]:
    """Validate an API request before executing it."""
    try:
        # Add Crustdata API key to headers if provided
        if headers and "x-api-key" in headers:
            test_headers = headers.copy()
        else:
            return False, "Missing API key", ["Add 'x-api-key' header with your Crustdata API key"]

        # Test the request with minimal payload first
        async with httpx.AsyncClient() as client:
            test_response = await client.request(
                method=method,
                url=endpoint,
                headers=test_headers,
                timeout=5.0
            )

        if test_response.status_code == 401:
            return False, "Invalid API key", ["Check if your Crustdata API key is valid"]
        elif test_response.status_code == 403:
            return False, "Forbidden", ["Verify you have permission to access this endpoint"]
        elif test_response.status_code >= 400:
            return False, f"API error: {test_response.status_code}", [
                "Verify the endpoint URL is correct",
                "Check if the endpoint is available",
                "Ensure your request format matches the API requirements"
            ]

        return True, "", []

    except Exception as e:
        return False, str(e), [
            "Check your internet connection",
            "Verify the API endpoint is accessible",
            "Ensure the request is properly formatted"
        ]

async def execute_api_request(endpoint: str, method: str, params: dict = None, headers: dict = None) -> dict:
    """Execute an API request with validation and error handling."""
    # Validate request first
    is_valid, error, suggestions = await validate_api_request(endpoint, method, params, headers)
    if not is_valid:
        return {
            "error": error,
            "suggestions": suggestions,
            "status": "error"
        }

    try:
        async with httpx.AsyncClient() as client:
            request_kwargs = {
                "url": endpoint,
                "method": method,
                "headers": headers or {},
                "timeout": 30.0
            }
            
            if params:
                if method == "GET":
                    request_kwargs["params"] = params
                else:
                    request_kwargs["json"] = params
            
            response = await client.request(**request_kwargs)
            
            try:
                result = response.json()
                return {
                    "data": result,
                    "status": "success" if response.status_code < 400 else "error",
                    "status_code": response.status_code
                }
            except json.JSONDecodeError:
                return {
                    "text": response.text,
                    "status": "success" if response.status_code < 400 else "error",
                    "status_code": response.status_code
                }
                
    except Exception as e:
        return {
            "error": str(e),
            "status": "error",
            "suggestions": [
                "Check your internet connection",
                "Verify the API endpoint is accessible",
                "Ensure the request is properly formatted"
            ]
        }

# Cache configuration
CACHE_EXPIRY = 3600  # 1 hour in seconds
MAX_CACHE_SIZE = 1000  # Maximum number of items in cache

# Rate limiting configuration
MAX_REQUESTS_PER_MINUTE = 60
REQUEST_WINDOW = 60  # seconds

# Add these configurations
SECRET_KEY = os.getenv("JWT_SECRET_KEY", "your-secret-key")  # Change in production
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "admin@example.com")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "admin123")  # Change in production

# User model
class User(BaseModel):
    email: str
    password: str
    is_admin: bool = False

async def get_user_by_email(email: str) -> Optional[Dict]:
    """Get user from Supabase by email."""
    try:
        response = supabase.table('users').select('*').eq('email', email).execute()
        if response.data and len(response.data) > 0:
            return response.data[0]
        return None
    except Exception as e:
        print(f"Error getting user: {str(e)}")
        return None

async def create_user_in_db(user: User) -> bool:
    """Create a new user in Supabase."""
    try:
        hashed_password = bcrypt.hashpw(user.password.encode(), bcrypt.gensalt()).decode()
        response = supabase.table('users').insert({
            'email': user.email,
            'password': hashed_password,
            'is_admin': user.is_admin
        }).execute()
        return bool(response.data)
    except Exception as e:
        print(f"Error creating user: {str(e)}")
        return False

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm="HS256")
    return encoded_jwt

class APIResponse:
    def __init__(self, success: bool, data: Any = None, error: str = None, suggestions: List[str] = None):
        self.success = success
        self.data = data
        self.error = error
        self.suggestions = suggestions or []
        self.timestamp = datetime.now()
    
    def to_dict(self) -> dict:
        """Convert response to dictionary format."""
        return {
            "success": self.success,
            "data": self.data,
            "error": self.error,
            "suggestions": self.suggestions,
            "timestamp": self.timestamp.isoformat()
        }

class ResponseCache:
    def __init__(self, expiry: int = CACHE_EXPIRY, max_size: int = MAX_CACHE_SIZE):
        self.cache = {}
        self.expiry = expiry
        self.max_size = max_size
        self.lock = asyncio.Lock()
    
    async def get(self, key: str) -> Optional[dict]:
        """Get cached response if not expired."""
        async with self.lock:
            if key in self.cache:
                entry = self.cache[key]
                if (datetime.now() - entry["timestamp"]).seconds < self.expiry:
                    return entry["data"]
                del self.cache[key]
            return None
    
    async def set(self, key: str, value: dict):
        """Cache response with timestamp."""
        async with self.lock:
            if len(self.cache) >= self.max_size:
                # Remove oldest entry
                oldest = min(self.cache.items(), key=lambda x: x[1]["timestamp"])
                del self.cache[oldest[0]]
            
            self.cache[key] = {
                "data": value,
                "timestamp": datetime.now()
            }

# Initialize cache
response_cache = ResponseCache()

class RateLimiter:
    def __init__(self, max_requests: int = MAX_REQUESTS_PER_MINUTE, window: int = REQUEST_WINDOW):
        self.max_requests = max_requests
        self.window = window
        self.requests = []
        self.lock = asyncio.Lock()
    
    async def check_limit(self, client_id: str) -> bool:
        """Check if request is within rate limit."""
        async with self.lock:
            now = datetime.now()
            # Remove old requests
            self.requests = [req for req in self.requests 
                           if (now - req["timestamp"]).seconds < self.window 
                           and req["client_id"] == client_id]
            
            if len(self.requests) >= self.max_requests:
                return False
            
            self.requests.append({
                "timestamp": now,
                "client_id": client_id
            })
            return True

# Initialize rate limiter
rate_limiter = RateLimiter()

def extract_api_calls(text: str) -> list[dict]:
    """Extract API calls from text using regex and parse them."""
    # Look for curl commands or JSON payloads
    curl_pattern = r"curl -X POST '([^']+)'[^{]*({[^}]+})"
    json_pattern = r"```json\s*({[^}]+})\s*```"
    
    api_calls = []
    
    # Extract from curl commands
    for match in re.finditer(curl_pattern, text):
        endpoint, payload = match.groups()
        try:
            params = json.loads(payload)
            api_calls.append({"endpoint": endpoint, "params": params})
        except json.JSONDecodeError:
            continue
    
    # Extract from JSON blocks
    for match in re.finditer(json_pattern, text):
        try:
            params = json.loads(match.group(1))
            # Try to determine endpoint from context
            for key, endpoint in CRUSTDATA_ENDPOINTS.items():
                if key in text.lower():
                    api_calls.append({"endpoint": endpoint, "params": params})
                    break
        except json.JSONDecodeError:
            continue
    
    return api_calls

def fetch_documentation():
    """Read and combine content from all documentation files in docs/ directory."""
    content = []
    base_dir = os.path.dirname(os.path.abspath(__file__))  # Get the directory containing app.py
    docs_dir = os.path.join(base_dir, 'docs')
    
    print(f"\n=== Reading documentation from directory: {docs_dir} ===")
    
    if not os.path.exists(docs_dir):
        print(f"Warning: Documentation directory does not exist: {docs_dir}")
        return """
        # Crustdata API Documentation
        
        The documentation files are currently not available. 
        I can still help you with general API usage questions and best practices.
        """
    
    # Walk through all files in docs directory
    for root, _, files in os.walk(docs_dir):
        for file in sorted(files):  # Sort files for consistent ordering
            if file.endswith('.md'):  # Only process markdown files
                file_path = os.path.join(root, file)
                try:
                    print(f"Reading documentation from: {file_path}")
                    with open(file_path, 'r', encoding='utf-8') as f:
                        file_content = f.read()
                        # Add a header with the relative path from docs directory
                        rel_path = os.path.relpath(file_path, docs_dir)
                        content.append(f"\n## {rel_path}\n")
                        content.append(file_content)
                        print(f"Successfully read {rel_path}")
                except Exception as e:
                    print(f"Error reading documentation file: {str(e)}")
                    print(f"File path: {file_path}")
                    continue
    
    if not content:
        print("Warning: No content was read from documentation files")
        return """
        # Crustdata API Documentation
        
        The documentation files are currently not available. 
        I can still help you with general API usage questions and best practices.
        """
    
    final_content = "\n".join(content)
    print("\n=== Documentation loaded successfully ===")
    return final_content

@app.on_event("startup")
async def startup_event():
    """Initialize API documentation cache and start file watcher on startup."""
    global api_docs_cache
    api_docs_cache = fetch_documentation()
    # Start the file watcher in a separate thread
    observer = setup_docs_watcher()
    # Store the observer in app state to prevent garbage collection
    app.state.docs_observer = observer

@app.on_event("shutdown")
async def shutdown_event():
    """Stop the file watcher on shutdown."""
    if hasattr(app.state, 'docs_observer'):
        app.state.docs_observer.stop()
        app.state.docs_observer.join()

async def generate_chat_response(prompt: str, conversation_id: str):
    try:
        response = model.generate_content(
            prompt,
            stream=True,
            generation_config={
                "temperature": 0.7,
                "top_p": 0.8,
                "top_k": 40,
            }
        )
        
        full_response = ""
        for chunk in response:
            if chunk.text:
                full_response += chunk.text
                yield f"data: {json.dumps({'text': chunk.text})}\n\n"
        
        # Save assistant's response
        assistant_message = MessageCreate(
            chat_id=UUID(conversation_id),
            role="assistant",
            content=full_response
        )
        await create_message_db(assistant_message)
            
    except Exception as e:
        error_message = f"Error generating response: {str(e)}"
        print(error_message)
        yield f"data: {json.dumps({'error': error_message})}\n\n"

async def generate_chat_title(message: str) -> str:
    """Generate a chat title based on the first message."""
    try:
        # Use Gemini to generate a concise title
        prompt = f"""Generate a very concise title (4-6 words) for a chat that starts with this message: "{message}"
        The title should capture the main topic or question.
        Response should be ONLY the title, nothing else."""
        
        response = model.generate_content(
            prompt,
            generation_config={
                "temperature": 0.3,
                "top_p": 0.8,
                "top_k": 40,
                "max_output_tokens": 30,
            }
        )
        
        title = response.text.strip().strip('"').strip()
        # Limit title length and remove any newlines
        title = title.replace('\n', ' ')[:50]
        return title if title else "New Conversation"
    except Exception as e:
        print(f"Error generating title: {str(e)}")
        return "New Conversation"

@app.post("/api/chat")
async def chat(request: ChatRequest):
    try:
        # Create a new chat if conversation_id is not provided
        if not request.conversation_id:
            # Generate title from the first message
            title = await generate_chat_title(request.message)
            chat = await create_chat_db(ChatCreate(title=title))
            conversation_id = str(chat["id"])
        else:
            conversation_id = request.conversation_id
            chat = await get_chat_by_id(conversation_id)
            if not chat:
                raise HTTPException(status_code=404, detail="Chat not found")
        
        # Save user message
        user_message = MessageCreate(
            chat_id=UUID(conversation_id),
            role="user",
            content=request.message
        )
        await create_message_db(user_message)
        
        # Generate AI response
        prompt = f"""You are a helpful customer support agent for Crustdata's APIs. 
        Your job is to help the user with their API questions and provide them with the best possible solutions.
        You can make API requests to help answer questions or demonstrate functionality.
        Always make api requests if you are giving examples.
        
        Context:
        {api_docs_cache}
        
        User message: {request.message}"""

        return StreamingResponse(
            generate_chat_response(prompt, conversation_id),
            media_type='text/event-stream',
            headers={
                'Cache-Control': 'no-cache',
                'Connection': 'keep-alive',
                'X-Accel-Buffering': 'no'
            }
        )
    except Exception as e:
        print(f"Chat endpoint error: {str(e)}")
        return JSONResponse(
            {"error": str(e)},
            status_code=500
        )

# Add endpoint to get conversation history
@app.get("/api/chat/history/{conversation_id}")
async def get_chat_history(conversation_id: str):
    try:
        history = await conversation_state.get_history(conversation_id)
        return JSONResponse({"history": history})
    except Exception as e:
        print(f"Error getting chat history: {str(e)}")
        return JSONResponse(
            {"error": "Failed to retrieve chat history"},
            status_code=500
        )

@app.get("/api/docs", response_class=HTMLResponse)
async def get_docs():
    """Public endpoint to get API documentation."""
    try:
        return HTMLResponse(api_docs_cache)
    except Exception as e:
        print(f"Error in get_docs: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

def get_rate_limit_key(fingerprint: str, ip: str) -> str:
    """Create a unique key combining fingerprint and IP."""
    combined = f"{fingerprint}:{ip}"
    return hashlib.sha256(combined.encode()).hexdigest()

def check_rate_limit(key: str) -> Dict[str, int]:
    """Check the rate limit for a given key."""
    try:
        now = datetime.utcnow()
        
        # Get rate limit info from PostgreSQL
        db = next(get_db())
        result = db.execute("""
            SELECT count, reset_at 
            FROM rate_limits 
            WHERE key = :key
        """, {"key": key}).fetchone()
        
        if not result:
            # Initialize new rate limit
            db.execute("""
                INSERT INTO rate_limits (key, count, reset_at)
                VALUES (:key, 0, :reset_at)
            """, {
                "key": key,
                "reset_at": now + timedelta(hours=24)
            })
            db.commit()
            return {"remaining": 25, "total": 25, "reset_at": (now + timedelta(hours=24)).isoformat()}
        
        count, reset_at = result
        
        if now >= reset_at:
            # Reset if 24 hours have passed
            db.execute("""
                UPDATE rate_limits 
                SET count = 0, reset_at = :reset_at
                WHERE key = :key
            """, {
                "key": key,
                "reset_at": now + timedelta(hours=24)
            })
            db.commit()
            return {"remaining": 25, "total": 25, "reset_at": (now + timedelta(hours=24)).isoformat()}
        
        remaining = max(0, 25 - count)
        return {
            "remaining": remaining,
            "total": 25,
            "reset_at": reset_at.isoformat()
        }
    except Exception as e:
        print(f"Database error in check_rate_limit: {str(e)}")
        return {"remaining": 25, "total": 25, "reset_at": now.isoformat()}

@app.post("/api/rate-limit")
async def check_rate_limits(request: Request):
    try:
        data = await request.json()
        fingerprint = data.get("fingerprint")
        if not fingerprint:
            raise HTTPException(status_code=400, detail="Fingerprint is required")

        client_ip = request.client.host
        key = get_rate_limit_key(fingerprint, client_ip)
        limit_info = check_rate_limit(key)

        return {
            "remaining": limit_info["remaining"],
            "total": limit_info["total"],
            "isLimited": limit_info["remaining"] <= 0
        }
    except Exception as e:
        print(f"Error in check_rate_limits: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/rate-limit/increment")
async def increment_rate_limit(request: Request):
    try:
        data = await request.json()
        fingerprint = data.get("fingerprint")
        if not fingerprint:
            raise HTTPException(status_code=400, detail="Fingerprint is required")

        client_ip = request.client.host
        key = get_rate_limit_key(fingerprint, client_ip)
        
        db = next(get_db())
        # Get current rate limit info
        result = db.execute("""
            SELECT count, reset_at 
            FROM rate_limits 
            WHERE key = :key
        """, {"key": key}).fetchone()
        
        now = datetime.utcnow()
        
        if not result:
            # Initialize new rate limit
            db.execute("""
                INSERT INTO rate_limits (key, count, reset_at)
                VALUES (:key, 1, :reset_at)
            """, {
                "key": key,
                "reset_at": now + timedelta(hours=24)
            })
            db.commit()
            return {
                "remaining": 24,
                "total": 25,
                "isLimited": False
            }
        
        count, reset_at = result
        
        if now >= reset_at:
            # Reset if 24 hours have passed
            db.execute("""
                UPDATE rate_limits 
                SET count = 1, reset_at = :reset_at
                WHERE key = :key
            """, {
                "key": key,
                "reset_at": now + timedelta(hours=24)
            })
            db.commit()
            return {
                "remaining": 24,
                "total": 25,
                "isLimited": False
            }
        
        # Check if rate limited
        remaining = max(0, 25 - count)
        if remaining <= 0:
            raise HTTPException(status_code=429, detail="Rate limit exceeded")
        
        # Increment count
        db.execute("""
            UPDATE rate_limits 
            SET count = count + 1
            WHERE key = :key
        """, {"key": key})
        db.commit()
        
        # Get updated remaining count
        remaining = max(0, 25 - (count + 1))
        return {
            "remaining": remaining,
            "total": 25,
            "isLimited": remaining <= 0
        }
    except HTTPException:
        raise
        with get_db() as db:
            # Get current rate limit info
            result = db.execute("""
                SELECT count, reset_at 
                FROM rate_limits 
                WHERE key = :key
            """, {"key": key}).fetchone()
            
            now = datetime.utcnow()
            
            if not result:
                # Initialize new rate limit
                db.execute("""
                    INSERT INTO rate_limits (key, count, reset_at)
                    VALUES (:key, 1, :reset_at)
                """, {
                    "key": key,
                    "reset_at": now + timedelta(hours=24)
                })
                db.commit()
                return {
                    "remaining": 24,
                    "total": 25,
                    "isLimited": False
                }
            
            count, reset_at = result
            
            if now >= reset_at:
                # Reset if 24 hours have passed
                db.execute("""
                    UPDATE rate_limits 
                    SET count = 1, reset_at = :reset_at
                    WHERE key = :key
                """, {
                    "key": key,
                    "reset_at": now + timedelta(hours=24)
                })
                db.commit()
                return {
                    "remaining": 24,
                    "total": 25,
                    "isLimited": False
                }
            
            # Check if rate limited
            remaining = max(0, 25 - count)
            if remaining <= 0:
                raise HTTPException(status_code=429, detail="Rate limit exceeded")
            
            # Increment count
            db.execute("""
                UPDATE rate_limits 
                SET count = count + 1
                WHERE key = :key
            """, {"key": key})
            db.commit()
            
            # Get updated remaining count
            remaining = max(0, 25 - (count + 1))
            return {
                "remaining": remaining,
                "total": 25,
                "isLimited": remaining <= 0
            }
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error in increment_rate_limit: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# Add these models after the existing ones
class Chat(BaseModel):
    id: UUID
    title: str
    user_id: Optional[UUID] = None
    created_at: datetime
    updated_at: datetime

class ChatCreate(BaseModel):
    title: str = "New Conversation"

class ChatUpdate(BaseModel):
    title: str

class MessageCreate(BaseModel):
    chat_id: UUID
    role: str
    content: str

# Add these functions before the chat endpoints
async def create_chat_db(chat: ChatCreate) -> dict:
    try:
        response = supabase.table('chats').insert({
            'title': chat.title,
            'user_id': None  # We'll add user support later
        }).execute()
        return response.data[0] if response.data else None
    except Exception as e:
        print(f"Error creating chat: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to create chat: {str(e)}")

async def get_chat_by_id(chat_id: str) -> Optional[dict]:
    try:
        response = supabase.table('chats').select('*').eq('id', chat_id).single().execute()
        return response.data if response.data else None
    except Exception as e:
        print(f"Error getting chat: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get chat: {str(e)}")

async def create_message_db(message: MessageCreate) -> dict:
    try:
        response = supabase.table('messages').insert({
            'chat_id': str(message.chat_id),
            'role': message.role,
            'content': message.content
        }).execute()
        return response.data[0] if response.data else None
    except Exception as e:
        print(f"Error creating message: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to create message: {str(e)}")

async def get_user_chats(db, user_id: Optional[UUID] = None, limit: int = 50) -> List[dict]:
    query = """
        SELECT id, title, user_id, created_at, updated_at
        FROM chats
        WHERE user_id IS NULL OR user_id = :user_id
        ORDER BY updated_at DESC
        LIMIT :limit
    """
    result = db.execute(query, {"user_id": user_id, "limit": limit})
    return [dict(row) for row in result.fetchall()]

# Chat management endpoints
@app.post("/api/chats")
async def create_chat_endpoint(chat: ChatCreate):
    try:
        # If no title is provided, generate one
        if not chat.title or chat.title == "New Conversation":
            title = await generate_chat_title("Start of a new conversation")
            chat.title = title

        response = supabase.table('chats').insert({
            'title': chat.title,
        }).execute()
        return {"chat": response.data[0]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/chats")
async def get_chats():
    try:
        response = supabase.table('chats').select('*').order('created_at', desc=True).execute()
        return {"chats": response.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/chat/{chat_id}")
async def get_chat_endpoint(chat_id: str):
    try:
        chat_response = supabase.table('chats').select('*').eq('id', chat_id).single().execute()
        messages_response = supabase.table('messages').select('*').eq('chat_id', chat_id).order('created_at').execute()
        
        if not chat_response.data:
            raise HTTPException(status_code=404, detail="Chat not found")
            
        return {
            "chat": chat_response.data,
            "messages": messages_response.data
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/chat/{chat_id}")
async def update_chat_endpoint(chat_id: str, chat: ChatCreate):
    try:
        response = supabase.table('chats').update({
            'title': chat.title,
            'updated_at': datetime.utcnow().isoformat()
        }).eq('id', chat_id).execute()
        
        if not response.data:
            raise HTTPException(status_code=404, detail="Chat not found")
            
        return {"chat": response.data[0]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/chat/{chat_id}")
async def delete_chat_endpoint(chat_id: str):
    try:
        # Delete messages first due to foreign key constraint
        supabase.table('messages').delete().eq('chat_id', chat_id).execute()
        response = supabase.table('chats').delete().eq('id', chat_id).execute()
        
        if not response.data:
            raise HTTPException(status_code=404, detail="Chat not found")
            
        return {"success": True}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("BACKEND_PORT", 8001))
    uvicorn.run(app, host="0.0.0.0", port=port) 