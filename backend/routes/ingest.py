"""
Ingest route - Extract insights from raw text using Groq LLM.
POST /api/ingest
"""

from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from models import IngestRequest
from services.groq_client import GroqClient
from database import get_db
from datetime import datetime
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/ingest")
async def ingest_text(request: IngestRequest):
    try:
        # Validate source text
        if not request.source_text or len(request.source_text.strip()) < 10:
            raise HTTPException(
                status_code=400,
                detail="source_text must be at least 10 characters",
            )

        # Initialize Groq client
        try:
            groq = GroqClient()
        except ValueError as e:
            logger.error(f"Groq initialization failed: {e}")
            raise HTTPException(status_code=500, detail=str(e))

        # Extract insights from text using Groq
        logger.info(
            f"Extracting insights from {request.source_type} ({len(request.source_text)} chars)..."
        )
        extracted = await groq.extract_insights(
            source_text=request.source_text, source_type=request.source_type
        )

        if not extracted:
            logger.warning(
                f"No insights extracted from {request.source_type}. Returning empty result."
            )
            return {
                "insights": [],
                "count": 0,
                "source_type": request.source_type,
                "timestamp": datetime.utcnow().isoformat(),
                "message": "No insights extracted from the provided text.",
            }

        # Save insights to MongoDB
        db = await get_db()
        insights_collection = db.insights

        response_insights = []

        for item in extracted:
            # Build full insight document
            insight_doc = {
                "source_text": request.source_text[:500],  # Store first 500 chars
                "source_type": request.source_type,
                "pain_point": item.get("pain_point", ""),
                "segment": item.get("segment", "smb"),
                "theme": item.get("theme", "Other"),
                "severity": item.get("severity", 3),
                "quote": item.get("quote", ""),
                "sentiment": item.get("sentiment", "neutral"),
                "created_at": datetime.utcnow(),
            }

            # Insert into MongoDB
            result = await insights_collection.insert_one(insight_doc)
            insight_id = str(result.inserted_id)

            # Build response insight (all fields as JSON-serializable types)
            response_insight = {
                "_id": insight_id,
                "source_text": insight_doc["source_text"],
                "source_type": insight_doc["source_type"],
                "pain_point": insight_doc["pain_point"],
                "segment": insight_doc["segment"],
                "theme": insight_doc["theme"],
                "severity": insight_doc["severity"],
                "quote": insight_doc["quote"],
                "sentiment": insight_doc["sentiment"],
                "created_at": insight_doc["created_at"].isoformat(),
            }
            response_insights.append(response_insight)

        logger.info(
            f"✓ Saved {len(response_insights)} insights to MongoDB from {request.source_type}"
        )

        return {
            "extracted": len(response_insights),
            "insights": response_insights,
            "message": f"{len(response_insights)} insights extracted",
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error during ingest: {str(e)}")
        raise HTTPException(
            status_code=500, detail=f"Ingest failed: {str(e)}"
        )
