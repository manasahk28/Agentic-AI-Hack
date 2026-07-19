"""
Insights route - Get filterable list of insights, delete insights.
GET /api/insights
DELETE /api/insights/{insight_id}
"""

from fastapi import APIRouter, Query, HTTPException
from database import get_db
from datetime import datetime
from bson import ObjectId
import logging

logger = logging.getLogger(__name__)
router = APIRouter()



@router.get("/insights")
async def get_insights(
    segment: str = Query(None, description="Filter by segment: enterprise, smb, free"),
    theme: str = Query(None, description="Filter by theme (partial match)"),
    sentiment: str = Query(None, description="Filter by sentiment: positive, negative, neutral"),
    min_severity: int = Query(1, ge=1, le=5),
    max_severity: int = Query(5, ge=1, le=5),
    limit: int = Query(50, ge=1, le=500),
    skip: int = Query(0, ge=0),
):
    """
    Get filterable list of insights with optional filtering.

    Args:
        segment: Filter by customer segment
        theme: Filter by theme (case-insensitive partial match)
        sentiment: Filter by sentiment
        min_severity: Minimum severity (1-5)
        max_severity: Maximum severity (1-5)
        limit: Number of insights to return
        skip: Number of insights to skip (for pagination)

    Returns:
        {
            "insights": list of insights,
            "count": number returned,
            "total": total matching insights,
            "skip": skip value used,
            "limit": limit value used,
            "timestamp": current timestamp
        }
    """
    try:
        db = await get_db()
        insights_collection = db.insights

        # Build filter
        filter_dict = {}

        if segment:
            if segment not in ["enterprise", "smb", "free"]:
                return {
                    "error": "Invalid segment. Must be enterprise, smb, or free.",
                    "insights": [],
                }
            filter_dict["segment"] = segment

        if theme:
            # Case-insensitive partial match
            filter_dict["theme"] = {"$regex": theme, "$options": "i"}

        if sentiment:
            if sentiment not in ["positive", "negative", "neutral"]:
                return {
                    "error": "Invalid sentiment. Must be positive, negative, or neutral.",
                    "insights": [],
                }
            filter_dict["sentiment"] = sentiment

        # Severity range
        filter_dict["severity"] = {"$gte": min_severity, "$lte": max_severity}

        # Fetch insights
        cursor = (
            insights_collection.find(filter_dict)
            .sort("created_at", -1)
            .skip(skip)
            .limit(limit)
        )
        insights = await cursor.to_list(length=limit)

        # Convert ObjectId to string and format response
        formatted_insights = []
        for insight in insights:
            formatted = {
                "_id": str(insight["_id"]),
                "source_text": insight.get("source_text", ""),
                "source_type": insight.get("source_type", ""),
                "pain_point": insight.get("pain_point", ""),
                "segment": insight.get("segment", ""),
                "theme": insight.get("theme", ""),
                "severity": insight.get("severity", 0),
                "quote": insight.get("quote", ""),
                "sentiment": insight.get("sentiment", ""),
                "created_at": (
                    insight["created_at"].isoformat()
                    if isinstance(insight.get("created_at"), datetime)
                    else insight.get("created_at")
                ),
            }
            formatted_insights.append(formatted)

        # Get total count
        total = await insights_collection.count_documents(filter_dict)

        logger.info(f"✓ Retrieved {len(formatted_insights)} insights (total: {total})")

        return {
            "insights": formatted_insights,
            "count": len(formatted_insights),
            "total": total,
            "skip": skip,
            "limit": limit,
            "timestamp": datetime.utcnow().isoformat(),
        }

    except Exception as e:
        logger.error(f"Error fetching insights: {str(e)}")
        return {"error": str(e), "insights": []}



@router.delete("/insights/{insight_id}")
async def delete_insight(insight_id: str):
    """
    Delete an insight by ID.

    Args:
        insight_id: The MongoDB ObjectId of the insight to delete

    Returns:
        {
            "success": bool,
            "message": str,
            "deleted_id": str
        }
    """
    try:
        db = await get_db()
        insights_collection = db.insights

        # Validate ObjectId format
        try:
            object_id = ObjectId(insight_id)
        except Exception:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid insight ID format: {insight_id}"
            )

        # Delete the insight
        result = await insights_collection.delete_one({"_id": object_id})

        if result.deleted_count == 0:
            raise HTTPException(
                status_code=404,
                detail=f"Insight not found: {insight_id}"
            )

        logger.info(f"✓ Deleted insight: {insight_id}")

        return {
            "success": True,
            "message": f"Insight {insight_id} deleted successfully",
            "deleted_id": insight_id
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting insight: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error deleting insight: {str(e)}"
        )

    except Exception as e:
        logger.error(f"Error fetching insights: {str(e)}")
        return {"error": str(e), "insights": []}
