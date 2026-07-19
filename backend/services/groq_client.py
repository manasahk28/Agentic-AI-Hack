"""
Groq API client for LLM-powered insight extraction, querying, and brief generation.
Uses Llama 3.3 70B model for high-quality reasoning.
"""

import os
import json
import asyncio
import time
from pathlib import Path
from datetime import datetime
from groq import Groq
from dotenv import load_dotenv
import logging

load_dotenv()
logger = logging.getLogger(__name__)


class DateTimeEncoder(json.JSONEncoder):
    """Custom JSON encoder to handle datetime objects."""
    def default(self, obj):
        if isinstance(obj, datetime):
            return obj.isoformat()
        return super().default(obj)


async def retry_with_backoff(func, max_retries=3, initial_delay=2):
    """Retry a function with exponential backoff for rate limits."""
    for attempt in range(max_retries):
        try:
            return await func()
        except Exception as e:
            error_msg = str(e)
            if "rate_limit_exceeded" in error_msg or "429" in error_msg:
                if attempt < max_retries - 1:
                    wait_time = initial_delay * (2 ** attempt)
                    logger.warning(f"Rate limit hit. Retrying in {wait_time}s... (attempt {attempt + 1}/{max_retries})")
                    await asyncio.sleep(wait_time)
                    continue
            raise
    return None


# Load prompt templates
PROMPTS_DIR = Path(__file__).parent.parent / "prompts"


def load_prompt(filename: str) -> str:
    """Load a prompt template from the prompts directory."""
    try:
        with open(PROMPTS_DIR / filename, "r") as f:
            return f.read()
    except FileNotFoundError:
        logger.warning(f"Prompt file not found: {filename}")
        return ""


class GroqClient:
    """Client for Groq API interactions using Llama 3.3 70B model."""

    def __init__(self):
        """Initialize Groq client with API key from environment."""
        self.api_key = os.getenv("GROQ_API_KEY")
        if not self.api_key:
            raise ValueError(
                "GROQ_API_KEY not set in environment. "
                "Get a free key from https://console.groq.com"
            )
        self.client = Groq(api_key=self.api_key)
        self.model = "llama-3.3-70b-versatile"

    async def extract_insights(self, source_text: str, source_type: str) -> list:
        """
        Extract structured insights from raw text using Groq Llama 3.3.

        Args:
            source_text: Raw input text (transcript, ticket, survey)
            source_type: Type of source (transcript, ticket, survey)

        Returns:
            List of extracted insights with schema
        """
        try:
            # Load extraction prompt
            extraction_prompt = load_prompt("extraction.txt")
            if not extraction_prompt:
                logger.error("Could not load extraction prompt")
                return []

            # Build the user message with context
            user_message = f"""Source type: {source_type}

Raw text:
{source_text}"""

            logger.info(f"Extracting insights from {source_type} ({len(source_text)} chars)")

            # Call Groq API with retry logic
            async def call_groq():
                return self.client.chat.completions.create(
                    model=self.model,
                    messages=[
                        {
                            "role": "system",
                            "content": extraction_prompt,
                        },
                        {
                            "role": "user",
                            "content": user_message,
                        },
                    ],
                    temperature=0.1,
                    max_tokens=4096,
                    top_p=1,
                )

            message = await retry_with_backoff(call_groq)
            if not message:
                logger.error("Failed to extract insights after retries")
                return []

            response_text = message.choices[0].message.content.strip()

            # Parse JSON response
            insights = json.loads(response_text)

            # Validate response is a list
            if not isinstance(insights, list):
                logger.warning(f"Expected list, got {type(insights)}")
                return []

            # Validate each insight has required fields
            validated = []
            required_fields = {
                "pain_point",
                "segment",
                "theme",
                "severity",
                "quote",
                "sentiment",
            }

            for item in insights:
                if not isinstance(item, dict):
                    continue

                # Check all required fields present
                if required_fields.issubset(item.keys()):
                    # Validate field types
                    try:
                        if not isinstance(item["severity"], int) or not (
                            1 <= item["severity"] <= 5
                        ):
                            item["severity"] = max(1, min(5, int(item.get("severity", 3))))

                        if item["segment"] not in ["enterprise", "smb", "free"]:
                            item["segment"] = "smb"

                        if item["sentiment"] not in ["positive", "negative", "neutral"]:
                            item["sentiment"] = "neutral"

                        validated.append(item)
                    except (ValueError, TypeError):
                        continue

            logger.info(
                f"✓ Extracted {len(validated)} validated insights from {source_type}"
            )
            return validated

        except json.JSONDecodeError as e:
            logger.error(f"JSON parse error in extraction: {e}")
            return []
        except Exception as e:
            logger.error(f"Error in extract_insights: {str(e)}")
            return []

    async def query_insights(self, question: str, insights_list: list) -> str:
        """
        Answer a natural language question about insights.

        Args:
            question: User's question about the insights
            insights_list: List of insight dictionaries

        Returns:
            Natural language answer string
        """
        try:
            # Load query prompt
            query_prompt_template = load_prompt("query.txt")
            if not query_prompt_template:
                logger.error("Could not load query prompt")
                return "Error: Could not load query prompt."

            # Format insights as readable JSON (top 10 by severity - reduced from 20)
            sorted_insights = sorted(
                insights_list, key=lambda x: x.get("severity", 0), reverse=True
            )[:10]

            insights_json = json.dumps(sorted_insights, indent=2, cls=DateTimeEncoder)

            # Format the prompt
            query_prompt = query_prompt_template.format(
                insights=insights_json, question=question
            )

            logger.info(f"Querying insights: {question[:50]}...")

            # Call Groq API with retry logic
            async def call_groq():
                return self.client.chat.completions.create(
                    model=self.model,
                    messages=[
                        {
                            "role": "user",
                            "content": query_prompt,
                        },
                    ],
                    temperature=0.3,
                    max_tokens=512,
                    top_p=1,
                )

            message = await retry_with_backoff(call_groq)
            if not message:
                return "Error: Failed to get response after retries"

            answer = message.choices[0].message.content.strip()

            logger.info("✓ Generated query response")
            return answer

        except Exception as e:
            logger.error(f"Error in query_insights: {str(e)}")
            return f"Error processing query: {str(e)}"

    async def generate_brief(
        self, themes_list: list, top_insights_list: list
    ) -> str:
        """
        Generate a PM roadmap brief from themes and insights.

        Args:
            themes_list: List of aggregated themes with stats
            top_insights_list: List of top insights by impact

        Returns:
            Formatted executive brief as string
        """
        try:
            # Load brief prompt
            brief_prompt_template = load_prompt("brief.txt")
            if not brief_prompt_template:
                logger.error("Could not load brief prompt")
                return "Error: Could not load brief prompt."

            # Format themes and insights for context (reduced to save tokens)
            themes_json = json.dumps(themes_list[:5], indent=2, cls=DateTimeEncoder)
            top_insights_json = json.dumps(top_insights_list[:8], indent=2, cls=DateTimeEncoder)

            # Format the prompt
            brief_prompt = brief_prompt_template.format(
                themes=themes_json, top_insights=top_insights_json
            )

            logger.info("Generating PM roadmap brief...")

            # Call Groq API with retry logic
            async def call_groq():
                return self.client.chat.completions.create(
                    model=self.model,
                    messages=[
                        {
                            "role": "user",
                            "content": brief_prompt,
                        },
                    ],
                    temperature=0.2,
                    max_tokens=1024,
                    top_p=1,
                )

            message = await retry_with_backoff(call_groq)
            if not message:
                return "Error: Failed to generate brief after retries"

            brief = message.choices[0].message.content.strip()

            # Clean up markdown code blocks if present
            if brief.startswith("```"):
                brief = brief.replace("```", "").strip()
            if brief.startswith("markdown"):
                brief = brief[8:].strip()

            logger.info("✓ Generated PM brief")
            return brief

        except Exception as e:
            logger.error(f"Error in generate_brief: {str(e)}")
            return f"Error generating brief: {str(e)}"
