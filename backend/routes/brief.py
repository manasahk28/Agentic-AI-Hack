"""
Brief route - Generate PM roadmap brief from insights.
Also handles GET /stats and GET /trends endpoints.
"""

from fastapi import APIRouter, HTTPException
from models import BriefRequest
from services.groq_client import GroqClient
from services.aggregation import compute_impact_score, compute_theme_stats
from database import get_db
from datetime import datetime, timedelta
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/brief")
async def generate_brief(request: BriefRequest):
    try:
        db = await get_db()
        insights_collection = db.insights

        # Build pipeline with optional segment filter
        pipeline = []
        
        # Add match stage if segment is specified
        if request.segment:
            pipeline.append({"$match": {"segment": request.segment}})
        
        pipeline.extend([
            {
                "$group": {
                    "_id": "$theme",
                    "frequency": {"$sum": 1},
                    "avg_severity": {"$avg": "$severity"},
                    "segments": {"$addToSet": "$segment"},
                    "count_enterprise": {
                        "$sum": {"$cond": [{"$eq": ["$segment", "enterprise"]}, 1, 0]}
                    },
                    "count_smb": {
                        "$sum": {"$cond": [{"$eq": ["$segment", "smb"]}, 1, 0]}
                    },
                    "count_free": {
                        "$sum": {"$cond": [{"$eq": ["$segment", "free"]}, 1, 0]}
                    },
                    "sample_quotes": {"$push": "$quote"},
                }
            },
            {"$sort": {"frequency": -1}},
            {"$limit": 20},
        ])

        themes_raw = await insights_collection.aggregate(pipeline).to_list(None)

        if not themes_raw:
            logger.warning("No themes found for brief generation")
            return {
                "brief": "No insights available yet. Please ingest customer feedback first.",
                "insights_analyzed": 0,
                "themes_analyzed": 0,
                "timestamp": datetime.utcnow().isoformat(),
            }

        # Compute enriched theme stats
        themes = compute_theme_stats(themes_raw)

        # Get top insights by severity with optional segment filter
        top_insights_pipeline = []
        
        # Add match stage if segment is specified
        if request.segment:
            top_insights_pipeline.append({"$match": {"segment": request.segment}})
        
        top_insights_pipeline.extend([
            {"$sort": {"severity": -1, "created_at": -1}},
            {"$limit": 15},
            {
                "$project": {
                    "pain_point": 1,
                    "segment": 1,
                    "theme": 1,
                    "severity": 1,
                    "quote": 1,
                    "created_at": 1,
                }
            },
        ])

        top_insights = await insights_collection.aggregate(
            top_insights_pipeline
        ).to_list(15)

        # Convert ObjectId to string and datetime to ISO format
        for insight in top_insights:
            insight["_id"] = str(insight["_id"])
            insight["created_at"] = insight["created_at"].isoformat() if isinstance(insight.get("created_at"), datetime) else str(insight.get("created_at", ""))

        # Initialize Groq client
        try:
            groq = GroqClient()
        except ValueError as e:
            logger.error(f"Groq initialization failed: {e}")
            raise HTTPException(status_code=500, detail=str(e))

        # Generate brief with Groq
        logger.info(f"Generating brief from {len(themes)} themes...")
        brief = await groq.generate_brief(themes_list=themes, top_insights_list=top_insights)

        # Get total insight count
        total_insights = await insights_collection.count_documents({})

        logger.info(f"✓ Generated brief from {total_insights} insights")

        return {
            "brief": brief,
            "insights_analyzed": total_insights,
            "themes_analyzed": len(themes),
            "timestamp": datetime.utcnow().isoformat(),
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generating brief: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Brief generation failed: {str(e)}")


@router.get("/stats")
async def get_stats():
    try:
        db = await get_db()
        insights_collection = db.insights

        total_insights = await insights_collection.count_documents({})

        if total_insights == 0:
            return {
                "total_insights": 0,
                "total_themes": 0,
                "segment_breakdown": {"enterprise": 0, "smb": 0, "free": 0},
                "avg_severity": 0,
                "severity_distribution": {},
                "timestamp": datetime.utcnow().isoformat(),
            }

        # Count by segment
        segment_pipeline = [
            {"$group": {"_id": "$segment", "count": {"$sum": 1}}},
        ]

        segment_counts = await insights_collection.aggregate(
            segment_pipeline
        ).to_list(None)
        segment_dict = {item["_id"]: item["count"] for item in segment_counts}

        # Count unique themes
        themes = await insights_collection.distinct("theme")

        # Average severity
        # Average severity
        severity_pipeline = [
            {
                "$group": {
                    "_id": None,
                    "avg_severity": {"$avg": "$severity"},
                    "severity_dist": {
                        "$push": "$severity"
                    }
                }
            }
        ]
        
        severity_result = await insights_collection.aggregate(
            severity_pipeline
        ).to_list(1)
        
        avg_severity = 0
        severity_distribution = {}
        if severity_result:
            avg_severity = severity_result[0].get("avg_severity", 0)
            severities = severity_result[0].get("severity_dist", [])
            for sev in severities:
                severity_distribution[str(sev)] = severity_distribution.get(str(sev), 0) + 1

        # Get last uploaded timestamp (most recent created_at)
        last_uploaded_pipeline = [
            {"$sort": {"created_at": -1}},
            {"$limit": 1},
            {"$project": {"created_at": 1}},
        ]
        last_uploaded_result = await insights_collection.aggregate(
            last_uploaded_pipeline
        ).to_list(1)
        last_uploaded = (
            last_uploaded_result[0]["created_at"].isoformat()
            if last_uploaded_result
            else None
        )

        return {
            "total_insights": total_insights,
            "total_themes": len(themes),
            "segment_breakdown": {
                "enterprise": segment_dict.get("enterprise", 0),
                "smb": segment_dict.get("smb", 0),
                "free": segment_dict.get("free", 0),
            },
            "avg_severity": round(avg_severity, 2),
            "severity_distribution": severity_distribution,
            "last_uploaded": last_uploaded,
            "timestamp": datetime.utcnow().isoformat(),
        }
    except Exception as e:
        logger.error(f"Stats endpoint error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))



@router.get("/trends")
async def get_trends(days: int = 7):
    try:
        db = await get_db()
        insights_collection = db.insights

        # Get insights from the last N days
        cutoff_date = datetime.utcnow() - timedelta(days=days)

        pipeline = [
            {"$match": {"created_at": {"$gte": cutoff_date}}},
            {
                "$group": {
                    "_id": {
                        "date": {"$dateToString": {"format": "%Y-%m-%d", "date": "$created_at"}},
                        "theme": "$theme",
                    },
                    "count": {"$sum": 1},
                    "avg_severity": {"$avg": "$severity"},
                }
            },
            {
                "$project": {
                    "_id": 0,
                    "date": "$_id.date",
                    "theme": "$_id.theme",
                    "count": 1,
                    "avg_severity": {"$round": ["$avg_severity", 2]},
                }
            },
            {"$sort": {"date": -1}},
        ]

        trends = await insights_collection.aggregate(pipeline).to_list(None)

        return {
            "trends": trends,
            "days": days,
            "timestamp": datetime.utcnow().isoformat(),
        }

    except Exception as e:
        logger.error(f"Error fetching trends: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
