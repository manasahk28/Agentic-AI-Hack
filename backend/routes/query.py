"""
Query route - Natural language Q&A over insights using Groq LLM.
POST /api/query
"""

from fastapi import APIRouter, HTTPException
from models import QueryRequest
from services.groq_client import GroqClient
from database import get_db
from datetime import datetime
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/query")
async def query_insights(request: QueryRequest):
    try:
        # Validate question
        if not request.question or len(request.question.strip()) < 3:
            raise HTTPException(
                status_code=400, detail="Question must be at least 3 characters"
            )

        # Detect help/onboarding questions
        help_keywords = [
            "how to", "how do i", "help", "getting started", "new user", 
            "tutorial", "guide", "what is", "what does", "how does this work",
            "don't know", "confused", "unclear", "explain", "where is"
        ]
        question_lower = request.question.lower().strip()
        is_help_question = any(keyword in question_lower for keyword in help_keywords)
        
        if is_help_question:
            return {
                "question": request.question,
                "answer": (
                    "Welcome! This app helps you organize and analyze customer feedback.\n\n"
                    "Here's how to get started: First, use the Ingest Widget at the top to upload customer feedback from transcripts, support tickets, or surveys. The AI automatically extracts key insights and organizes them by theme and customer segment.\n\n"
                    "Once you have data, you'll see themes on the dashboard—these are the main topics customers are talking about. Each theme shows how many customers mentioned it, how severe the issue is, and what segments are affected most.\n\n"
                    "You can ask questions about the data in the Query Bar. For example, try 'What are the main pain points?' or 'Which features do enterprise customers want most?' The AI will search through the feedback and give you an answer based on what customers actually said.\n\n"
                    "If you want a high-level overview, click 'Generate Product Roadmap Brief' to get AI-generated summaries and recommendations.\n\n"
                    "Start by uploading a small sample of feedback to see how it works. The more feedback you add, the better the insights become."
                ),
                "is_help_response": True,
                "source_insights": 0,
                "timestamp": datetime.utcnow().isoformat(),
            }

        db = await get_db()
        insights_collection = db.insights

        # Fetch all insights from database (limit to prevent token overflow)
        logger.info(f"Fetching insights for query: {request.question[:50]}...")
        insights_cursor = insights_collection.find({}).limit(100).sort("created_at", -1)
        insights = await insights_cursor.to_list(length=100)

        if not insights:
            logger.warning("No insights found in database for query")
            return {
                "question": request.question,
                "answer": "No insights found in database yet. Please ingest some customer feedback first.",
                "source_insights": 0,
                "timestamp": datetime.utcnow().isoformat(),
            }
        # Convert ObjectId to string for JSON serialization
        for insight in insights:
            insight["_id"] = str(insight["_id"])

        # Initialize Groq client
        try:
            groq = GroqClient()
        except ValueError as e:
            logger.error(f"Groq initialization failed: {e}")
            raise HTTPException(status_code=500, detail=str(e))

        # Query with Groq
        logger.info(f"Querying {len(insights)} insights...")
        answer = await groq.query_insights(
            question=request.question, insights_list=insights
        )

        logger.info(f"✓ Generated answer for query")

        return {
            "question": request.question,
            "answer": answer,
            "source_insights": len(insights),
            "timestamp": datetime.utcnow().isoformat(),
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error during query: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Query failed: {str(e)}")
