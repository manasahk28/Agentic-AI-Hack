"""
Quick test to verify Groq is returning sentiment fields.
Run: python test_groq_sentiment.py
"""
import asyncio
import json
from services.groq_client import GroqClient

async def test_extraction():
    groq = GroqClient()
    
    # Test positive feedback (but likely about a problem)
    test_text = """
    Customer: "I was really struggling with the onboarding process initially, but the team helped me through it. 
    Now I'm happy with how it works. Great support!"
    """
    
    print("Testing extraction with positive audio content...")
    print(f"Input: {test_text}\n")
    
    insights = await groq.extract_insights(test_text, "transcript")
    
    print(f"Extracted {len(insights)} insights:\n")
    for i, insight in enumerate(insights):
        print(f"Insight {i+1}:")
        print(json.dumps(insight, indent=2))
        print(f"Sentiment: {insight.get('sentiment', 'MISSING')}\n")

if __name__ == "__main__":
    asyncio.run(test_extraction())
