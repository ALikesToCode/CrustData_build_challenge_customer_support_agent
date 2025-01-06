import os
import re
import json
import httpx
from fastapi import FastAPI, HTTPException, Request, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel
import google.generativeai as genai
from dotenv import load_dotenv
from typing import Dict, List, Tuple, Any, Optional
import asyncio
from datetime import datetime, timedelta
import bcrypt
import jwt
from supabase import create_client, Client
import hashlib
import redis
import json

load_dotenv()

# Initialize Redis client
redis_client = redis.Redis(
    host=os.getenv("REDIS_HOST", "localhost"),
    port=int(os.getenv("REDIS_PORT", "6379")),
    db=0,
    decode_responses=True
)

# Initialize Supabase client (but don't expose it directly)
supabase_url = os.getenv("SUPABASE_URL")
supabase_key = os.getenv("SUPABASE_ANON_KEY")  # Use the anon key for database operations
supabase: Client = create_client(supabase_url, supabase_key)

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

# Configure Gemini with new SDK
GOOGLE_API_KEY = os.getenv("NEXT_PUBLIC_GEMINI_API_KEY")
if not GOOGLE_API_KEY:
    raise ValueError("GOOGLE_API_KEY environment variable is not set")

try:
    genai.configure(api_key=GOOGLE_API_KEY)
    model = genai.GenerativeModel("gemini-2.0-flash-exp")
except Exception as e:
    raise RuntimeError(f"Failed to initialize Gemini model: {str(e)}")

# Crustdata API endpoints
CRUSTDATA_ENDPOINTS = {
    "discovery": "https://api.crustdata.com/v1/discovery",
    "enrichment": "https://api.crustdata.com/v1/enrichment",
    "dataset": "https://api.crustdata.com/v1/dataset"
}

# Documentation files
DOC_FILES = [
    os.path.join("docs", "Discovery_And_Enrichment_API.md"),
    os.path.join("docs", "examples.md")
]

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

async def execute_api_request(endpoint: str, params: dict) -> APIResponse:
    """Execute an API request and analyze the response."""
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(endpoint, json=params, timeout=30.0)
            
            try:
                response_data = response.json()
            except json.JSONDecodeError:
                return APIResponse(False, error="Invalid JSON response", suggestions=[
                    "Check if the API endpoint is correct",
                    "Verify the response format"
                ])

            if response.status_code == 200:
                return APIResponse(True, data=response_data)
            
            # Analyze error response and provide suggestions
            error_msg = response_data.get('error', {}).get('message', str(response.text))
            suggestions = analyze_error_and_suggest_fixes(error_msg, params, endpoint)
            
            return APIResponse(False, error=error_msg, suggestions=suggestions)
            
    except httpx.TimeoutException:
        return APIResponse(False, error="Request timed out", suggestions=[
            "Check your internet connection",
            "The API endpoint might be experiencing high latency",
            "Consider increasing the timeout value"
        ])
    except Exception as e:
        return APIResponse(False, error=str(e), suggestions=[
            "Verify the API endpoint is accessible",
            "Check your network connection",
            "Ensure the request payload is properly formatted"
        ])

def analyze_error_and_suggest_fixes(error_msg: str, params: dict, endpoint: str) -> List[str]:
    """Analyze API errors and suggest fixes."""
    suggestions = []
    
    # Common error patterns and their fixes
    if "authentication" in error_msg.lower() or "unauthorized" in error_msg.lower():
        suggestions.extend([
            "Check if your API key is valid",
            "Ensure the API key has the necessary permissions",
            "Verify the API key is properly formatted"
        ])
    
    if "validation" in error_msg.lower():
        suggestions.extend([
            "Verify all required fields are present in the request",
            "Check the data types of all parameters",
            "Ensure values are within acceptable ranges"
        ])
    
    if "rate limit" in error_msg.lower():
        suggestions.extend([
            "Implement request rate limiting",
            "Consider upgrading your API plan",
            "Add exponential backoff to your requests"
        ])
    
    # Parameter-specific suggestions
    for param, value in params.items():
        if param in error_msg.lower():
            suggestions.append(f"Check the value of '{param}': {value}")
        if value is None or value == "":
            suggestions.append(f"Parameter '{param}' is empty or null")
    
    return suggestions

async def test_and_fix_api_call(call: dict) -> Tuple[bool, dict, List[str], Any]:
    """Test an API call and attempt to fix any issues."""
    endpoint = call["endpoint"]
    original_params = call["params"]
    
    # Try the original request
    response = await execute_api_request(endpoint, original_params)
    if response.success:
        return True, original_params, ["API call successful"], response.data
    
    # If failed, try to fix common issues
    fixed_params = original_params.copy()
    fixes_applied = []
    
    # Remove null or empty values
    for key in list(fixed_params.keys()):
        if fixed_params[key] is None or fixed_params[key] == "":
            del fixed_params[key]
            fixes_applied.append(f"Removed empty parameter: {key}")
    
    # Try with fixed parameters
    if fixes_applied:
        response = await execute_api_request(endpoint, fixed_params)
        if response.success:
            return True, fixed_params, fixes_applied + ["Fixed API call successful"], response.data
    
    return False, original_params, response.suggestions, None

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
    """Read and combine content from documentation files."""
    content = []
    base_dir = os.path.dirname(os.path.abspath(__file__))  # Get the directory containing app.py
    
    for doc_file in DOC_FILES:
        try:
            full_path = os.path.join(base_dir, doc_file)
            print(f"\n=== Reading documentation from: {full_path} ===")
            if not os.path.exists(full_path):
                print(f"Warning: Documentation file does not exist: {full_path}")
                continue
                
            with open(full_path, 'r', encoding='utf-8') as f:
                file_content = f.read()
                content.append(f"\n## {os.path.basename(doc_file)}\n")
                content.append(file_content)
                print(f"Successfully read {doc_file}")
        except Exception as e:
            print(f"Error reading documentation file: {str(e)}")
            print(f"Base directory: {base_dir}")
            print(f"Attempted file path: {full_path}")
            continue
    
    if not content:
        print("Warning: No content was read from documentation files")
        # Return a default message instead of None
        return """
        # Crustdata API Documentation
        
        The documentation files are currently not available. 
        I can still help you with general API usage questions and best practices.
        
        Common endpoints:
        - Discovery API: https://api.crustdata.com/v1/discovery
        - Enrichment API: https://api.crustdata.com/v1/enrichment
        - Dataset API: https://api.crustdata.com/v1/dataset
        """
    
    final_content = "\n".join(content)
    print("\n=== Documentation loaded successfully ===")
    return final_content

# Cache for API documentation
api_docs_cache = None

class ChatRequest(BaseModel):
    message: str
    api_key: str

@app.on_event("startup")
async def startup_event():
    """Initialize API documentation cache on startup."""
    global api_docs_cache
    api_docs_cache = fetch_documentation()

@app.get("/", response_class=HTMLResponse)
async def root(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})

@app.post("/api/chat")
async def chat(request: ChatRequest):
    """Handle chat requests with improved error handling and caching."""
    if not api_docs_cache:
        raise HTTPException(
            status_code=500, 
            detail={
                "message": "API documentation not loaded",
                "suggestion": "Please try again in a few minutes or contact support"
            }
        )
    
    # Use environment variable if specified
    effective_api_key = GOOGLE_API_KEY if request.api_key == "use_env" else request.api_key
    
    # Configure Gemini with the effective API key
    try:
        genai.configure(api_key=effective_api_key)
        model = genai.GenerativeModel("gemini-2.0-flash-exp")
    except Exception as e:
        raise HTTPException(
            status_code=401,
            detail={
                "message": "Invalid API key",
                "suggestion": "Please check your Gemini API key or ensure the environment variable is set correctly"
            }
        )
    
    # Check rate limit
    if not await rate_limiter.check_limit(effective_api_key):
        raise HTTPException(
            status_code=429,
            detail={
                "message": "Too many requests",
                "suggestion": f"Please wait {REQUEST_WINDOW} seconds before trying again"
            }
        )
    
    # Check cache
    cache_key = f"{effective_api_key}:{request.message}"
    cached_response = await response_cache.get(cache_key)
    if cached_response:
        return cached_response
    
    try:
        # Construct the prompt with context and improved formatting
        prompt = f"""You are a helpful customer support agent for Crustdata's APIs. 
        Your job is to help the user with their API questions and provide them with the best possible solutions.
        You should give them examples of how to use the API and how to fix common issues.
        You should also think and reason and reflect on your answer before giving it to the user.
        Give the user only the information they need to know to solve their problem.
        
        Context:
        {api_docs_cache}
        
        User message: {request.message}
        
        Guidelines for API Examples:
        1. Ensure completeness and correctness
        2. Include full curl commands or JSON payloads
        3. Use proper code block formatting (```json or ```bash)
        4. Test all API calls before providing them
        5. Fix any issues found during testing
        6. Include error handling examples
        7. Provide clear explanations for each API call
        
        Please provide a clear, concise, and well-structured answer based on the documentation."""
        
        # Get initial response with improved error handling
        try:
            response = model.generate_content(prompt)
            if not response or not response.text:
                raise ValueError("Empty response from model")
            response_text = response.text
        except Exception as e:
            print(f"Gemini API Error: {str(e)}")  # Add logging
            raise HTTPException(
                status_code=500,
                detail={
                    "message": f"Failed to generate response: {str(e)}",
                    "suggestion": "Please try again or rephrase your question"
                }
            )
        
        response_data = {
            "response": response_text,
            "timestamp": datetime.now().isoformat()
        }
        
        # Cache the response
        await response_cache.set(cache_key, response_data)
        return response_data
        
    except HTTPException:
        raise  # Re-raise HTTP exceptions
    except Exception as e:
        print(f"Unexpected error: {str(e)}")  # Add logging
        raise HTTPException(
            status_code=500,
            detail={
                "message": f"Internal server error: {str(e)}",
                "suggestion": "Please try again or contact support if the issue persists"
            }
        )

@app.get("/api/docs", response_class=HTMLResponse)
async def get_docs():
    """Public endpoint to get API documentation."""
    try:
        docs_content = ""
        for doc_file in DOC_FILES:
            with open(doc_file, 'r') as f:
                docs_content += f.read() + "\n\n"
        return docs_content  # Return the string directly, not a dict
    except Exception as e:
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
        with get_db() as db:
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

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("BACKEND_PORT", 8001))
    uvicorn.run(app, host="0.0.0.0", port=port) 