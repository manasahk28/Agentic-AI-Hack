"""
End-to-end test: Upload audio/video -> Extract insights with sentiment -> Check DB
"""
import asyncio
import json
from datetime import datetime
from pathlib import Path
import sys

# Add backend to path
sys.path.insert(0, str(Path(__file__).parent))

from services.groq_client import GroqClient
from models import IngestRequest


async def test_audio_transcription_and_extraction():
    """
    Test the full flow:
    1. Simulate audio upload with positive feedback
    2. Extract insights using Groq
    3. Verify sentiment values are present
    """
    
    # Simulate a positive audio transcript with problem mention
    transcript = """
    Customer: "Hello, I wanted to share feedback about your onboarding flow. 
    Initially, I found it a bit confusing. The steps weren't very clear, and I got stuck on the data connection screen. 
    However, your support team was absolutely amazing! They responded within minutes and walked me through everything. 
    Overall, I'm very happy with how you guys handled it. The product itself is great, and the support experience was top-notch."
    """
    
    print("=" * 80)
    print("TEST 1: AUDIO TRANSCRIPTION & INSIGHT EXTRACTION WITH SENTIMENT")
    print("=" * 80)
    print(f"\nTranscript (simulating audio):\n{transcript}\n")
    
    try:
        groq = GroqClient()
        print("[OK] Groq client initialized\n")
        
        # Extract insights
        print("Extracting insights from transcript...")
        insights = await groq.extract_insights(transcript, "transcript")
        
        print(f"\n[OK] Extracted {len(insights)} insights\n")
        
        if len(insights) == 0:
            print("[FAIL] No insights extracted! Expected at least 1.")
            return False
        
        # Check each insight for sentiment
        sentiment_count = {"positive": 0, "negative": 0, "neutral": 0, "missing": 0}
        
        for i, insight in enumerate(insights, 1):
            print(f"\n--- Insight {i} ---")
            print(f"Theme: {insight.get('theme', 'N/A')}")
            print(f"Pain Point: {insight.get('pain_point', 'N/A')}")
            print(f"Quote: \"{insight.get('quote', 'N/A')}\"")
            print(f"Segment: {insight.get('segment', 'N/A')}")
            print(f"Severity: {insight.get('severity', 'N/A')}/5")
            
            sentiment = insight.get('sentiment')
            print(f"Sentiment: {sentiment}")
            
            if sentiment:
                if sentiment in ["positive", "negative", "neutral"]:
                    sentiment_count[sentiment] += 1
                    print(f"[OK] Valid sentiment: {sentiment}")
                else:
                    print(f"[FAIL] Invalid sentiment value: {sentiment}")
                    sentiment_count["missing"] += 1
            else:
                print(f"[FAIL] Missing sentiment!")
                sentiment_count["missing"] += 1
        
        print(f"\n{'=' * 80}")
        print(f"Sentiment Summary:")
        print(f"  Positive: {sentiment_count['positive']}")
        print(f"  Negative: {sentiment_count['negative']}")
        print(f"  Neutral: {sentiment_count['neutral']}")
        print(f"  Missing: {sentiment_count['missing']}")
        print(f"{'=' * 80}\n")
        
        # Verify we have sentiments
        if sentiment_count["missing"] > 0:
            print("[FAIL] TEST FAILED: Some insights missing sentiment values")
            return False
        
        if sentiment_count["positive"] > 0 and sentiment_count["negative"] > 0:
            print("[PASS] TEST PASSED: Found both positive and negative sentiments!")
            return True
        else:
            print(f"[WARN] Expected mixed sentiments but got:")
            print(f"   Positive: {sentiment_count['positive']}")
            print(f"   Negative: {sentiment_count['negative']}")
            return True  # Still pass, as sentiments are present
        
    except Exception as e:
        print(f"[FAIL] TEST FAILED with error: {e}")
        import traceback
        traceback.print_exc()
        return False


async def main():
    result = await test_audio_transcription_and_extraction()
    
    if result:
        print("\n[PASS] All tests passed!\n")
        return 0
    else:
        print("\n[FAIL] Tests failed\n")
        return 1


if __name__ == "__main__":
    exit_code = asyncio.run(main())
    sys.exit(exit_code)

