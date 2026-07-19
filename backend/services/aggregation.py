"""
Aggregation utilities for insight analysis.
Handles impact scoring, theme statistics, and data enrichment.
"""

import logging
from typing import List, Dict, Any

logger = logging.getLogger(__name__)

# Segment value weights for impact scoring
SEGMENT_WEIGHTS = {"enterprise": 3, "smb": 2, "free": 1}

# Standard theme names (from extraction prompt)
STANDARD_THEMES = {
    "Onboarding Friction",
    "Search Quality",
    "Collaboration",
    "Data Export",
    "Pricing Confusion",
    "Performance Issues",
    "Mobile Experience",
    "Integration Gaps",
    "Support Quality",
    "Security Concerns",
}


def compute_impact_score(frequency: int, avg_severity: float, segments: List[str]) -> float:
    """
    Compute impact score for a theme.

    Formula: frequency × avg_severity × max_segment_weight_in_segments

    Args:
        frequency: Number of times this theme appears
        avg_severity: Average severity (1-5) across all insights for this theme
        segments: List of segments (enterprise, smb, free) that reported this theme

    Returns:
        Impact score as float, rounded to 2 decimal places
    """
    if not segments or frequency == 0:
        return 0.0

    # Get the highest segment weight for this theme
    max_weight = max(SEGMENT_WEIGHTS.get(seg, 1) for seg in segments)

    # Compute impact
    impact = frequency * avg_severity * max_weight

    return round(impact, 2)


def compute_theme_stats(raw_themes: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Compute enriched statistics for themes.

    Input: MongoDB aggregation result (list of grouped theme objects)
    Output: Same themes with added computed fields

    Args:
        raw_themes: List of theme aggregations from MongoDB

    Returns:
        List of themes with enriched stats, sorted by impact score descending
    """
    enriched = []

    for theme in raw_themes:
        try:
            # Extract aggregation fields
            frequency = theme.get("frequency", 1)
            avg_severity = theme.get("avg_severity", 3.0)

            # Get segment breakdown
            segments = theme.get("segments", [])
            segment_breakdown = {
                "enterprise": theme.get("count_enterprise", 0),
                "smb": theme.get("count_smb", 0),
                "free": theme.get("count_free", 0),
            }

            # Compute impact score
            impact_score = compute_impact_score(frequency, avg_severity, segments)

            # Get top quote (most commonly cited)
            quotes = theme.get("sample_quotes", [])
            top_quote = quotes[0] if quotes else "No quote available"

            # Build enriched theme object
            enriched_theme = {
                "_id": theme.get("_id"),
                "theme": theme.get("_id"),  # Duplicate for clarity
                "frequency": frequency,
                "avg_severity": round(avg_severity, 2),
                "impact_score": impact_score,
                "segments": segments,
                "segment_breakdown": segment_breakdown,
                "top_quote": top_quote,
            }

            enriched.append(enriched_theme)

        except Exception as e:
            logger.warning(f"Error processing theme {theme.get('_id')}: {e}")
            continue

    # Sort by impact score descending
    enriched_sorted = sorted(enriched, key=lambda x: x.get("impact_score", 0), reverse=True)

    logger.info(f"Computed stats for {len(enriched_sorted)} themes")
    return enriched_sorted


def aggregate_themes_by_segment(
    insights: List[Dict[str, Any]],
) -> Dict[str, List[Dict[str, Any]]]:
    """
    Aggregate insights by segment and theme.

    Args:
        insights: List of insight dictionaries from MongoDB

    Returns:
        Dictionary with keys enterprise/smb/free, each containing list of themes
    """
    segment_themes = {"enterprise": {}, "smb": {}, "free": {}}

    for insight in insights:
        segment = insight.get("segment", "smb")
        theme = insight.get("theme", "Other")
        severity = insight.get("severity", 3)

        if segment not in segment_themes:
            segment_themes[segment] = {}

        if theme not in segment_themes[segment]:
            segment_themes[segment][theme] = {
                "frequency": 0,
                "total_severity": 0,
                "count": 0,
            }

        segment_themes[segment][theme]["frequency"] += 1
        segment_themes[segment][theme]["total_severity"] += severity
        segment_themes[segment][theme]["count"] += 1

    return segment_themes


def enrich_with_segment_data(
    themes: List[Dict[str, Any]], segment_themes: Dict[str, List[Dict[str, Any]]]
) -> List[Dict[str, Any]]:
    """
    Enrich themes with segment-specific data.

    Args:
        themes: List of enriched theme objects
        segment_themes: Segmented theme aggregations

    Returns:
        Themes with additional segment context
    """
    for theme in themes:
        theme_name = theme.get("theme", "")
        segment_data = {}

        for segment in ["enterprise", "smb", "free"]:
            if (
                theme_name in segment_themes[segment]
                and segment_themes[segment][theme_name]["count"] > 0
            ):
                seg_info = segment_themes[segment][theme_name]
                segment_data[segment] = {
                    "count": seg_info["count"],
                    "avg_severity": round(
                        seg_info["total_severity"] / seg_info["count"], 2
                    ),
                }

        theme["segment_breakdown_detailed"] = segment_data

    return themes
