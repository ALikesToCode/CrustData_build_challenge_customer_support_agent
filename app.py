import os
import json
from datetime import datetime
from typing import Optional
from functools import lru_cache

import httpx
from fastapi import FastAPI, HTTPException, Request, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse
from pydantic import BaseModel, Field
import google.generativeai as genai
from dotenv import load_dotenv
from uuid import UUID

# Configuration and Environment Setup
class Settings:
    def __init__(self):
        load_dotenv()
        self.google_api_key = os.getenv("GEMINI_API_KEY")
        if not self.google_api_key:
            raise ValueError("GEMINI_API_KEY environment variable is not set")
        self.frontend_url = os.getenv("NEXT_PUBLIC_FRONTEND_URL", "http://localhost:3000")
        self.backend_port = int(os.getenv("BACKEND_PORT", 8001))

@lru_cache()
def get_settings():
    return Settings()

settings = get_settings()

# Initialize Gemini API
def initialize_gemini():
    try:
        genai.configure(api_key=settings.google_api_key)
        return genai.GenerativeModel("gemini-1.5-pro")
    except Exception as e:
        print(f"Error initializing Gemini: {str(e)}")
        raise

model = initialize_gemini()

# FastAPI Application Setup
app = FastAPI(
    title="CrustData API Support Bot",
    description="AI-powered customer support for CrustData APIs",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Models
class ChatRequest(BaseModel):
    message: str = Field(..., description="User's message")
    conversation_id: Optional[str] = Field(None, description="Unique conversation identifier")
    context: Optional[str] = Field(None, description="Additional context for the conversation")

    class Config:
        schema_extra = {
            "example": {
                "message": "How do I authenticate with the API?",
                "conversation_id": "123e4567-e89b-12d3-a456-426614174000",
                "context": "Previous discussion about API endpoints"
            }
        }

class MessageResponse(BaseModel):
    role: str = Field(..., description="Role of the message sender (user/assistant)")
    content: str = Field(..., description="Message content")
    timestamp: datetime = Field(default_factory=datetime.utcnow, description="Message timestamp")

# Chat Generation Logic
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
        
        for chunk in response:
            if chunk.text:
                yield f"data: {json.dumps({'text': chunk.text})}\n\n"
            
    except Exception as e:
        error_message = f"Error generating response: {str(e)}"
        print(error_message)
        yield f"data: {json.dumps({'error': error_message})}\n\n"

async def generate_chat_title(message: str) -> str:
    try:
        prompt = """Generate a very concise title (4-6 words) for a chat that starts with this message: "{message}"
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
        
        return response.text.strip().strip('"').strip().replace('\n', ' ')[:50] or "New Conversation"
    except Exception as e:
        print(f"Error generating title: {str(e)}")
        return "New Conversation"

# API Endpoints
@app.post("/api/chat", response_class=StreamingResponse)
async def chat(request: ChatRequest):
    """
    Process chat messages and generate AI responses
    """
    try:
        context = request.context or ""
        prompt = f"""You are a helpful customer support agent for Crustdata's APIs. 
        Your job is to help the user with their API questions and provide them with the best possible solutions.
        You can make API requests to help answer questions or demonstrate functionality.
        Always make api requests if you are giving examples.
        
        {context}
        
        User message: {request.message}"""

        return StreamingResponse(
            generate_chat_response(prompt, request.conversation_id or ""),
            media_type='text/event-stream',
            headers={
                'Cache-Control': 'no-cache',
                'Connection': 'keep-alive',
                'X-Accel-Buffering': 'no'
            }
        )
    except Exception as e:
        print(f"Chat endpoint error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/chat/title", response_model=dict)
async def generate_title(message: str):
    """
    Generate a title for a new chat conversation
    """
    try:
        title = await generate_chat_title(message)
        return {"title": title}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=settings.backend_port)