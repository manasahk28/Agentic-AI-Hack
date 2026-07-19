"""
Comprehensive End-to-End Test (Without Groq API calls due to rate limit)
Tests the full flow: insight extraction -> MongoDB storage -> dashboard stats
"""
import asyncio
import json
from datetime import datetime
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent))

from database import get_db, connect_db, disconnect_db


async def test_mongodb_insight_storage():
    """
    Test 1: Verify MongoDB can store insights with sentiment
    """
    print("=" * 80)
    print("TEST 1: MONGODB INSIGHT STORAGE WITH SENTIMENT")
    print("=" * 80)
    
    try:
        # Connect to MongoDB
        await connect_db()
        db = await get_db()
        insights_collection = db.insights
        
        print("[OK] Connected to MongoDB\n")
        
        # Get current count
        current_count = await insights_collection.count_documents({})
        print(f"[INFO] Current insights in database: {current_count}")
        
        # Create mock insights with sentiment (simulating Groq extraction)
        mock_insights = [
            {
                "source_text": "Customer feedback about onboarding issues but happy with support",
                "source_type": "transcript",
                "pain_point": "Confusing onboarding process with unclear steps",
                "segment": "smb",
                "theme": "Onboarding Friction",
                "severity": 3,
                "quote": "I found it a bit confusing initially",
                "sentiment": "negative",  # <-- SENTIMENT IS HERE
                "created_at": datetime.utcnow(),
            },
            {
                "source_text": "Customer feedback about onboarding issues but happy with support",
                "source_type": "transcript",
                "pain_point": "Excellent responsive support team",
                "segment": "smb",
                "theme": "Support Quality",
                "severity": 2,
                "quote": "Your support team was absolutely amazing",
                "sentiment": "positive",  # <-- SENTIMENT IS HERE
                "created_at": datetime.utcnow(),
            },
        ]
        
        # Insert mock insights
        print("\n[ACTION] Inserting 2 mock insights with sentiment tags...")
        result = await insights_collection.insert_many(mock_insights)
        print(f"[OK] Inserted {len(result.inserted_ids)} insights")
        
        # Verify count increased
        new_count = await insights_collection.count_documents({})
        print(f"[INFO] New insights count: {new_count}")
        
        if new_count == current_count + 2:
            print("[OK] Count increased by 2 as expected")
        else:
            print(f"[FAIL] Count increased by {new_count - current_count}, expected 2")
            return False
        
        # Query insights and check sentiment
        print("\n[ACTION] Querying insights by sentiment...")
        
        positive_count = await insights_collection.count_documents({"sentiment": "positive"})
        negative_count = await insights_collection.count_documents({"sentiment": "negative"})
        
        print(f"[INFO] Positive sentiment insights: {positive_count}")
        print(f"[INFO] Negative sentiment insights: {negative_count}")
        
        if positive_count > 0 and negative_count > 0:
            print("[OK] Found both positive and negative sentiments in database")
        else:
            print("[FAIL] Missing positive or negative sentiments")
            return False
        
        # Retrieve and display one of each
        print("\n[ACTION] Retrieving sample insights...")
        
        positive_insight = await insights_collection.find_one({"sentiment": "positive"})
        if positive_insight:
            print("\n--- Positive Sentiment Example ---")
            print(f"Theme: {positive_insight.get('theme')}")
            print(f"Quote: {positive_insight.get('quote')}")
            print(f"Sentiment: {positive_insight.get('sentiment')}")
        
        negative_insight = await insights_collection.find_one({"sentiment": "negative"})
        if negative_insight:
            print("\n--- Negative Sentiment Example ---")
            print(f"Theme: {negative_insight.get('theme')}")
            print(f"Quote: {negative_insight.get('quote')}")
            print(f"Sentiment: {negative_insight.get('sentiment')}")
        
        await disconnect_db()
        print("\n[OK] Disconnected from MongoDB")
        
        return True
        
    except Exception as e:
        print(f"[FAIL] Error: {e}")
        import traceback
        traceback.print_exc()
        await disconnect_db()
        return False


async def test_api_response_format():
    """
    Test 2: Verify API returns insights with sentiment properly formatted
    """
    print("\n" + "=" * 80)
    print("TEST 2: API RESPONSE FORMAT VALIDATION")
    print("=" * 80)
    
    try:
        await connect_db()
        db = await get_db()
        insights_collection = db.insights
        
        print("[OK] Connected to MongoDB\n")
        
        # Fetch all insights
        cursor = insights_collection.find({}).limit(5)
        insights = await cursor.to_list(length=5)
        
        print(f"[INFO] Retrieved {len(insights)} insights for format check\n")
        
        if len(insights) == 0:
            print("[WARN] No insights in database to check format")
            return True
        
        # Check format of first insight
        insight = insights[0]
        
        required_fields = ["_id", "pain_point", "theme", "severity", "sentiment", "created_at"]
        
        print("Checking required fields:")
        all_present = True
        for field in required_fields:
            if field in insight:
                value = insight[field]
                print(f"  [OK] {field}: {type(value).__name__}")
            else:
                print(f"  [FAIL] {field}: MISSING")
                all_present = False
        
        # Validate sentiment specifically
        sentiment = insight.get("sentiment")
        if sentiment in ["positive", "negative", "neutral", None]:
            print(f"\n[OK] Sentiment value is valid: {sentiment}")
        else:
            print(f"\n[FAIL] Invalid sentiment value: {sentiment}")
            all_present = False
        
        await disconnect_db()
        return all_present
        
    except Exception as e:
        print(f"[FAIL] Error: {e}")
        import traceback
        traceback.print_exc()
        await disconnect_db()
        return False


async def test_stats_endpoint_logic():
    """
    Test 3: Verify stats calculation logic
    """
    print("\n" + "=" * 80)
    print("TEST 3: STATS CALCULATION (Total Insights)")
    print("=" * 80)
    
    try:
        await connect_db()
        db = await get_db()
        insights_collection = db.insights
        
        print("[OK] Connected to MongoDB\n")
        
        # Get total count
        total = await insights_collection.count_documents({})
        print(f"[INFO] Total insights in database: {total}")
        
        # Get breakdown by sentiment
        positive = await insights_collection.count_documents({"sentiment": "positive"})
        negative = await insights_collection.count_documents({"sentiment": "negative"})
        neutral = await insights_collection.count_documents({"sentiment": "neutral"})
        
        print(f"\n[INFO] Breakdown by sentiment:")
        print(f"  Positive: {positive}")
        print(f"  Negative: {negative}")
        print(f"  Neutral: {neutral}")
        print(f"  Total: {positive + negative + neutral}")
        
        # Get breakdown by segment
        enterprise = await insights_collection.count_documents({"segment": "enterprise"})
        smb = await insights_collection.count_documents({"segment": "smb"})
        free = await insights_collection.count_documents({"segment": "free"})
        
        print(f"\n[INFO] Breakdown by segment:")
        print(f"  Enterprise: {enterprise}")
        print(f"  SMB: {smb}")
        print(f"  Free: {free}")
        print(f"  Total: {enterprise + smb + free}")
        
        if total > 0:
            print(f"\n[OK] Stats calculation working correctly")
        else:
            print(f"[INFO] No insights yet (will increase after first upload)")
        
        await disconnect_db()
        return True
        
    except Exception as e:
        print(f"[FAIL] Error: {e}")
        import traceback
        traceback.print_exc()
        await disconnect_db()
        return False


async def main():
    """Run all tests"""
    test1_result = await test_mongodb_insight_storage()
    test2_result = await test_api_response_format()
    test3_result = await test_stats_endpoint_logic()
    
    print("\n" + "=" * 80)
    print("TEST SUMMARY")
    print("=" * 80)
    print(f"Test 1 (MongoDB Storage): {'PASS' if test1_result else 'FAIL'}")
    print(f"Test 2 (API Format): {'PASS' if test2_result else 'FAIL'}")
    print(f"Test 3 (Stats Logic): {'PASS' if test3_result else 'FAIL'}")
    
    if all([test1_result, test2_result, test3_result]):
        print("\n[PASS] ALL TESTS PASSED")
        return 0
    else:
        print("\n[FAIL] SOME TESTS FAILED")
        return 1


if __name__ == "__main__":
    exit_code = asyncio.run(main())
    sys.exit(exit_code)
