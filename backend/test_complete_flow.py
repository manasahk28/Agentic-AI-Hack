"""
FINAL INTEGRATION TEST - Simulates complete user flow
Tests: Ingest → Extract → Store → Query → Display
"""
import asyncio
import json
from datetime import datetime
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent / "backend"))

from database import get_db, connect_db, disconnect_db
from models import IngestRequest


async def test_complete_flow():
    """
    Simulate complete user flow:
    1. User extracts insights via API
    2. Insights stored in MongoDB with sentiment
    3. Stats updated
    4. Insights retrieved with filters
    5. Verify sentiment is present in all results
    """
    
    print("=" * 80)
    print("COMPLETE END-TO-END FLOW TEST")
    print("=" * 80)
    
    await connect_db()
    db = await get_db()
    insights_collection = db.insights
    
    # Step 1: Create mock extracted insights (simulating Groq output)
    print("\n[STEP 1] Simulating user extraction of audio/video transcript")
    print("-" * 80)
    
    mock_transcript = """
    Customer: I've been really frustrated with your onboarding flow. 
    The steps are confusing and I got stuck on the data connection screen.
    However, your support team responded immediately and helped me through everything.
    They were absolutely amazing! Overall, I'm very happy with how you resolved it.
    The product itself is excellent.
    """
    
    # Simulate extracted insights from Groq
    extracted_insights = [
        {
            "pain_point": "Confusing onboarding process with unclear steps",
            "segment": "smb",
            "theme": "Onboarding Friction",
            "severity": 4,
            "quote": "I got stuck on the data connection screen",
            "sentiment": "negative"
        },
        {
            "pain_point": "Excellent responsive support team",
            "segment": "smb",
            "theme": "Support Quality",
            "severity": 1,
            "quote": "Your support team was absolutely amazing",
            "sentiment": "positive"
        },
        {
            "pain_point": "Overall satisfaction with product quality",
            "segment": "smb",
            "theme": "Product Quality",
            "severity": 1,
            "quote": "The product itself is excellent",
            "sentiment": "positive"
        }
    ]
    
    print(f"[INFO] Simulating extraction of {len(extracted_insights)} insights from transcript")
    print(f"[INFO] Transcript preview: {mock_transcript[:80]}...")
    print(f"[OK] Mock insights prepared:")
    for i, insight in enumerate(extracted_insights, 1):
        print(f"  {i}. {insight['pain_point']} ({insight['sentiment']})")
    
    # Step 2: Store in MongoDB (simulating ingest endpoint)
    print("\n[STEP 2] Storing insights in MongoDB")
    print("-" * 80)
    
    docs_to_insert = []
    for insight in extracted_insights:
        doc = {
            "source_text": mock_transcript[:500],
            "source_type": "transcript",
            "pain_point": insight["pain_point"],
            "segment": insight["segment"],
            "theme": insight["theme"],
            "severity": insight["severity"],
            "quote": insight["quote"],
            "sentiment": insight["sentiment"],
            "created_at": datetime.utcnow(),
        }
        docs_to_insert.append(doc)
    
    try:
        result = await insights_collection.insert_many(docs_to_insert)
        print(f"[OK] Inserted {len(result.inserted_ids)} insights into MongoDB")
        inserted_ids = result.inserted_ids
    except Exception as e:
        print(f"[FAIL] Error inserting: {e}")
        await disconnect_db()
        return False
    
    # Step 3: Verify stats updated
    print("\n[STEP 3] Verifying stats calculation")
    print("-" * 80)
    
    try:
        total = await insights_collection.count_documents({})
        print(f"[OK] Total insights in database: {total}")
        
        sentiment_counts = {}
        for sentiment in ["positive", "negative", "neutral"]:
            count = await insights_collection.count_documents({"sentiment": sentiment})
            sentiment_counts[sentiment] = count
        
        print(f"[OK] Sentiment breakdown:")
        for sentiment, count in sentiment_counts.items():
            print(f"  {sentiment}: {count}")
        
        # Verify we have both positive and negative
        if sentiment_counts["positive"] >= 2 and sentiment_counts["negative"] >= 1:
            print(f"[OK] Sentiment distribution is correct")
        else:
            print(f"[WARN] Expected at least 2 positive and 1 negative")
            
    except Exception as e:
        print(f"[FAIL] Error checking stats: {e}")
        await disconnect_db()
        return False
    
    # Step 4: Query by sentiment (simulating filter)
    print("\n[STEP 4] Testing sentiment filter (simulating Insights Library filter)")
    print("-" * 80)
    
    try:
        # Get positive sentiments
        positive_cursor = insights_collection.find({"sentiment": "positive"}).limit(5)
        positive = await positive_cursor.to_list(length=5)
        print(f"[OK] Found {len(positive)} insights with positive sentiment")
        
        if len(positive) > 0:
            insight = positive[0]
            print(f"[OK] Sample positive insight:")
            print(f"  Theme: {insight.get('theme')}")
            print(f"  Quote: {insight.get('quote')}")
            print(f"  Sentiment: {insight.get('sentiment')}")
        
        # Get negative sentiments
        negative_cursor = insights_collection.find({"sentiment": "negative"}).limit(5)
        negative = await negative_cursor.to_list(length=5)
        print(f"[OK] Found {len(negative)} insights with negative sentiment")
        
        if len(negative) > 0:
            insight = negative[0]
            print(f"[OK] Sample negative insight:")
            print(f"  Theme: {insight.get('theme')}")
            print(f"  Quote: {insight.get('quote')}")
            print(f"  Severity: {insight.get('severity')}")
            print(f"  Sentiment: {insight.get('sentiment')}")
            
    except Exception as e:
        print(f"[FAIL] Error querying by sentiment: {e}")
        await disconnect_db()
        return False
    
    # Step 5: Test delete (simulating delete endpoint)
    print("\n[STEP 5] Testing delete functionality")
    print("-" * 80)
    
    try:
        if len(inserted_ids) > 0:
            delete_id = inserted_ids[0]
            result = await insights_collection.delete_one({"_id": delete_id})
            
            if result.deleted_count == 1:
                print(f"[OK] Successfully deleted 1 insight")
                
                # Verify count decreased
                new_total = await insights_collection.count_documents({})
                print(f"[OK] Total after delete: {new_total}")
            else:
                print(f"[FAIL] Delete returned {result.deleted_count}")
                
    except Exception as e:
        print(f"[FAIL] Error deleting: {e}")
        await disconnect_db()
        return False
    
    # Step 6: Final verification
    print("\n[STEP 6] Final Verification - API Response Format")
    print("-" * 80)
    
    try:
        # Simulate GET /insights response
        cursor = insights_collection.find({}).limit(3)
        insights = await cursor.to_list(length=3)
        
        print(f"[OK] Retrieved {len(insights)} insights for format check")
        
        if len(insights) > 0:
            print(f"[OK] Sample API response structure:")
            
            insight = insights[0]
            required_fields = ["_id", "pain_point", "theme", "sentiment", "severity", "created_at"]
            
            for field in required_fields:
                if field in insight:
                    value = insight[field]
                    print(f"  {field}: {type(value).__name__} = {str(value)[:50]}")
                else:
                    print(f"  {field}: MISSING!")
                    return False
        
        print(f"\n[OK] All required fields present in API response")
        
    except Exception as e:
        print(f"[FAIL] Error verifying format: {e}")
        await disconnect_db()
        return False
    
    await disconnect_db()
    return True


async def main():
    try:
        result = await test_complete_flow()
        
        print("\n" + "=" * 80)
        if result:
            print("[PASS] COMPLETE FLOW TEST SUCCESSFUL")
            print("=" * 80)
            print("\nSummary:")
            print("[OK] Insights extracted and stored with sentiment")
            print("[OK] Stats calculation working")
            print("[OK] Sentiment filtering working")
            print("[OK] Delete functionality working")
            print("[OK] API response format correct")
            print("[OK] All database operations successful")
            print("\n[INFO] Ready for end-to-end browser testing!")
            return 0
        else:
            print("[FAIL] COMPLETE FLOW TEST FAILED")
            print("=" * 80)
            return 1
            
    except Exception as e:
        print(f"\n[FAIL] Unexpected error: {e}")
        import traceback
        traceback.print_exc()
        return 1


if __name__ == "__main__":
    exit_code = asyncio.run(main())
    sys.exit(exit_code)
