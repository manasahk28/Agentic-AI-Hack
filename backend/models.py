"""
Pydantic v2 data models for insights and requests.
"""

from pydantic import BaseModel, Field
from typing import Literal, Optional
from datetime import datetime


class InsightCreate(BaseModel):
    """Input model for creating a new insight."""
    source_text: str = Field(..., min_length=1, description="Raw text source")
    source_type: Literal["transcript", "ticket", "survey"] = Field(
        default="transcript", description="Type of source"
    )
    pain_point: str = Field(..., description="Extracted pain point")
    segment: Literal["enterprise", "smb", "free"] = Field(
        ..., description="Customer segment"
    )
    theme: str = Field(..., min_length=2, max_length=100, description="2-4 word theme label")
    severity: int = Field(..., ge=1, le=5, description="Severity rating 1-5")
    quote: str = Field(..., description="Direct customer quote")
    sentiment: Literal["positive", "negative", "neutral"] = Field(
        default="neutral", description="Sentiment of the quote"
    )


class InsightInDB(InsightCreate):
    """Insight as stored in database."""
    id: str = Field(..., alias="_id")
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True


class IngestRequest(BaseModel):
    """Request model for ingesting raw text."""
    source_text: str = Field(..., min_length=10, description="Raw text to ingest")
    source_type: str = Field(
        default="transcript",
        description="Source type: transcript, ticket, or survey"
    )


class QueryRequest(BaseModel):
    """Request model for natural language queries over insights."""
    question: str = Field(..., min_length=3, description="Question about insights")


class BriefRequest(BaseModel):
    """Request model for generating PM roadmap brief."""
    segment: Optional[Literal["enterprise", "smb", "free"]] = Field(
        default=None, description="Optional segment filter"
    )
