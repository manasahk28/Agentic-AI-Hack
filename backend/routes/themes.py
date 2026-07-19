"""
Themes route - Get aggregated themes with impact scores.
GET /api/themes
"""

from fastapi import APIRouter, Query
from database import get_db
from services.aggregation import compute_impact_score
from datetime import datetime
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/themes")
async def get_themes(
    segment: str = Query(None, description="Filter by segment: enterprise, smb, free"),
    limit: int = Query(20, ge=1, le=100),
    sort_by: str = Query(
        "impact_score", description="Sort by: impact_score, frequency, avg_severity"
    ),
):
    try:
        db = await get_db()
        insights_collection = db.insights

        # Build aggregation pipeline
        match_stage = {}
        if segment:
            if segment not in ["enterprise", "smb", "free"]:
                return {
                    "error": "Invalid segment. Must be enterprise, smb, or free.",
                    "themes": [],
                }
            match_stage = {"$match": {"segment": segment}}

        pipeline = []
        if match_stage:
            pipeline.append(match_stage)

        # Group by theme
        pipeline.extend(
            [
                {
                    "$group": {
                        "_id": "$theme",
                        "frequency": {"$sum": 1},
                        "avg_severity": {"$avg": "$severity"},
                        "segments": {"$addToSet": "$segment"},
                        "count_enterprise": {
                            "$sum": {
                                "$cond": [{"$eq": ["$segment", "enterprise"]}, 1, 0]
                            }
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
                {
                    "$project": {
                        "theme": "$_id",
                        "_id": 0,
                        "frequency": 1,
                        "avg_severity": {"$round": ["$avg_severity", 2]},
                        "segments": 1,
                        "count_enterprise": 1,
                        "count_smb": 1,
                        "count_free": 1,
                        "top_quote": {"$arrayElemAt": ["$sample_quotes", 0]},
                    }
                },
            ]
        )

        # Fetch themes before sorting (so we can compute scores)
        themes_raw = await insights_collection.aggregate(pipeline).to_list(None)

        # Compute impact scores for each theme
        for theme in themes_raw:
            theme["impact_score"] = compute_impact_score(
                frequency=theme.get("frequency", 1),
                avg_severity=theme.get("avg_severity", 3),
                segments=theme.get("segments", []),
            )

        # Sort by requested field
        valid_sort_fields = ["impact_score", "frequency", "avg_severity"]
        sort_field = sort_by if sort_by in valid_sort_fields else "impact_score"
        themes_sorted = sorted(
            themes_raw, key=lambda x: x.get(sort_field, 0), reverse=True
        )[:limit]

        logger.info(
            f"✓ Retrieved {len(themes_sorted)} themes (sorted by {sort_field})"
        )

        return {
            "themes": themes_sorted,
            "count": len(themes_sorted),
            "total_unique_themes": len(themes_raw),
            "sort_by": sort_field,
            "timestamp": datetime.utcnow().isoformat(),
        }

    except Exception as e:
        logger.error(f"Error fetching themes: {str(e)}")
        return {"error": str(e), "themes": []}
