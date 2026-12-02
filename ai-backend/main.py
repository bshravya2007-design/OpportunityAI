
import os
import time
import json
import logging

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from providers import get_provider

# Load environment variables
load_dotenv()
EXPRESS_API_URL = os.getenv(
    "EXPRESS_API_URL",
    "http://localhost:5001"
).rstrip("/")

# Logging configuration
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# AI provider configuration
provider = get_provider()

# FastAPI application
app = FastAPI(
    title="OpportunityAI",
    description="AI-powered student opportunity platform",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        os.getenv("FRONTEND_URL", "")
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

# API monitoring metrics
metrics = {
    "total_requests": 0,
    "successful_requests": 0,
    "failed_requests": 0,
    "total_response_time": 0.0
}


# Request monitoring middleware
@app.middleware("http")
async def monitor_requests(request: Request, call_next):
    start_time = time.time()
    metrics["total_requests"] += 1

    try:
        response = await call_next(request)

        if response.status_code < 400:
            metrics["successful_requests"] += 1
        else:
            metrics["failed_requests"] += 1

        return response

    except Exception:
        metrics["failed_requests"] += 1
        logger.exception("Request failed")
        raise

    finally:
        elapsed_time = time.time() - start_time
        metrics["total_response_time"] += elapsed_time


# Request models
class ChatRequest(BaseModel):
    message: str
    user_id: str = "guest"
    session_id: str = "opportunity-ai"


class FeedbackRequest(BaseModel):
    message: str
    user_id: str = "guest"
    session_id: str = "opportunity-ai"
    rating: int | None = None
    feedback_text: str = ""


# Fetch opportunities from Express backend and Supabase
async def fetch_opportunities():
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(
                f"{EXPRESS_API_URL}/api/opportunities"
            )

            response.raise_for_status()
            data = response.json()

            if isinstance(data, list):
                return data

            if isinstance(data, dict):
                return data.get("opportunities", [])

            return []

    except Exception as error:
        logger.error("Could not fetch opportunities: %s", error)
        return []


# Root endpoint
@app.get("/")
async def root():
    return {
        "success": True,
        "message": "OpportunityAI AI Backend is running!",
        "provider": os.getenv("AI_PROVIDER", "gemini")
    }


# Health endpoint
@app.get("/health")
async def health():
    return {
        "success": True,
        "status": "healthy",
        "provider": os.getenv("AI_PROVIDER", "gemini")
    }


# AI Chat endpoint
@app.post("/chat")
async def chat(request: ChatRequest):

    if not request.message.strip():
        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty."
        )

    opportunities = await fetch_opportunities()

    opportunity_context = json.dumps(
        opportunities,
        indent=2,
        default=str
    )

    prompt = f"""
You are OpportunityAI, a helpful AI assistant for college students.

Your purpose is to help students discover internships, hackathons,
certifications, scholarships and other career opportunities.

IMPORTANT RULES:
1. Use the opportunity data provided below when answering questions
   about available opportunities.
2. Never invent opportunity names, deadlines, organizations or links.
3. If the requested information is not available, clearly say so.
4. Give clear, beginner-friendly and useful answers.
5. Keep your answers organized and easy to understand.
6. If the user asks a general career or learning question, help them
   using your general knowledge.

AVAILABLE OPPORTUNITY DATA:
{opportunity_context}

USER QUESTION:
{request.message}

Provide a helpful answer:
"""

    try:
        answer = provider.generate(prompt)

        if not answer:
            raise ValueError("The AI provider returned an empty response.")

        logger.info(
            "AI response generated for user %s",
            request.user_id
        )

        return {
            "success": True,
            "answer": answer,
            "user_id": request.user_id,
            "session_id": request.session_id,
            "opportunities_used": len(opportunities)
        }

    except Exception as error:
        logger.exception("AI generation failed")

        raise HTTPException(
            status_code=502,
            detail="Sorry, I could not connect to the AI. Please try again."
        )


# Retrieve opportunities endpoint
@app.get("/retrieve")
async def retrieve(query: str = ""):

    if not query.strip():
        return {
            "success": True,
            "total": 0,
            "results": []
        }

    opportunities = await fetch_opportunities()

    search_query = query.lower()

    results = []

    for opportunity in opportunities:

        searchable_text = " ".join(
            str(opportunity.get(field, ""))
            for field in [
                "title",
                "organization",
                "type",
                "description",
                "skills"
            ]
        ).lower()

        if search_query in searchable_text:
            results.append(opportunity)

    return {
        "success": True,
        "total": len(results),
        "results": results
    }


# Feedback endpoint
@app.post("/feedback")
async def submit_feedback(request: FeedbackRequest):

    if not request.message.strip():
        raise HTTPException(
            status_code=400,
            detail="Message is required."
        )

    if (
        request.rating is not None
        and not 1 <= request.rating <= 5
    ):
        raise HTTPException(
            status_code=400,
            detail="Rating must be between 1 and 5."
        )

    feedback_data = {
        "userId": request.user_id,
        "sessionId": request.session_id,
        "message": request.message,
        "rating": request.rating,
        "feedbackText": request.feedback_text
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(
                f"{EXPRESS_API_URL}/api/feedback",
                json=feedback_data
            )

            response.raise_for_status()

            return response.json()

    except Exception:
        logger.exception("Feedback submission failed")

        raise HTTPException(
            status_code=500,
            detail="Could not save feedback."
        )


# Metrics endpoint
@app.get("/metrics")
async def get_metrics():

    total = metrics["total_requests"]

    average_response_time = (
        metrics["total_response_time"] / total
        if total > 0
        else 0
    )

    return {
        "success": True,
        "total_requests": total,
        "successful_requests": metrics["successful_requests"],
        "failed_requests": metrics["failed_requests"],
        "average_response_time_seconds": round(
            average_response_time,
            4
        )
    }
