"""
Test script to insert sample insight documents directly into MongoDB.
This script creates 5 insights with varying characteristics for testing delete and show more functionality.
"""

import os
import sys
from datetime import datetime, timedelta
from dotenv import load_dotenv
from pymongo import MongoClient

# Load environment variables
load_dotenv()

# MongoDB configuration
MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
MONGODB_DB = os.getenv("MONGODB_DB", "discoveryos")

def connect_to_mongodb():
    """Connect to MongoDB and return the client and database."""
    try:
        client = MongoClient(MONGODB_URI)
        db = client[MONGODB_DB]
        # Verify connection
        client.admin.command('ping')
        print(f"[OK] Connected to MongoDB: {MONGODB_DB}")
        return client, db
    except Exception as e:
        print(f"[ERROR] Failed to connect to MongoDB: {e}")
        sys.exit(1)

def create_sample_insights():
    """Create 5 sample insight documents with varied characteristics."""
    now = datetime.utcnow()
    
    insights = [
        {
            "source_text": "Our small business customers struggle with managing multiple vendor accounts. They report spending 3-4 hours per week just managing logins and paperwork. This is a significant pain point for the SMB segment.",
            "source_type": "interview",
            "pain_point": "Vendor account management takes excessive time",
            "segment": "smb",
            "theme": "Operations",
            "severity": 4,
            "quote": "We spend way too much time managing vendor accounts and passwords.",
            "sentiment": "negative",
            "created_at": now - timedelta(days=5),
        },
        {
            "source_text": "Enterprise customers need better integration with existing systems. They want API access to automate workflows but find our current integration limited. This is affecting adoption rates for enterprise clients.",
            "source_type": "support_ticket",
            "pain_point": "Limited integration capabilities with existing systems",
            "segment": "enterprise",
            "theme": "Integration",
            "severity": 3,
            "quote": "Your integration is too limited for our automated workflows.",
            "sentiment": "neutral",
            "created_at": now - timedelta(days=4),
        },
        {
            "source_text": "Mid-market companies are frustrated with the reporting capabilities. They need custom report generation, scheduled reports, and export to multiple formats. Currently, our standard reports don't meet their compliance requirements. This is a recurring complaint from the mid-market segment affecting retention.",
            "source_type": "focus_group",
            "pain_point": "Insufficient reporting and compliance capabilities",
            "segment": "mid-market",
            "theme": "Reporting",
            "severity": 5,
            "quote": "Your standard reports don't meet our compliance requirements. We need custom report generation, scheduled delivery, and the ability to export to PDF, Excel, and Tableau formats. Additionally, we need audit trails for all reports generated. This is critical for our quarterly compliance reviews and board presentations. Without this functionality, we're considering switching to competitors who offer these features.",
            "sentiment": "negative",
            "created_at": now - timedelta(days=3),
        },
        {
            "source_text": "Startup customers appreciate the ease of use but want more advanced features. They're willing to grow with the platform but feel limited by the current feature set. They suggest adding team collaboration features and role-based permissions.",
            "source_type": "feedback_form",
            "pain_point": "Need better team collaboration features",
            "segment": "startup",
            "theme": "Collaboration",
            "severity": 2,
            "quote": "We love the ease of use but need better team collaboration.",
            "sentiment": "positive",
            "created_at": now - timedelta(days=2),
        },
        {
            "source_text": "Customer support team reports that SMB users frequently encounter performance issues during peak hours. The application becomes slow and unresponsive, particularly when handling large datasets. This is causing frustration and leading to support tickets. The team suggests implementing caching and query optimization.",
            "source_type": "support_feedback",
            "pain_point": "Application performance degradation during peak usage",
            "segment": "smb",
            "theme": "Performance",
            "severity": 4,
            "quote": "The app becomes super slow during our busy hours, making it almost unusable.",
            "sentiment": "negative",
            "created_at": now - timedelta(days=1),
        },
    ]
    
    return insights

def insert_insights(db, insights):
    """Insert sample insights into the database."""
    insights_collection = db.insights
    
    try:
        # Insert all insights
        result = insights_collection.insert_many(insights)
        print(f"\n[OK] Successfully inserted {len(result.inserted_ids)} insights")
        
        # Display inserted insights with their IDs
        print("\nInserted insights:")
        print("-" * 100)
        
        for idx, inserted_id in enumerate(result.inserted_ids, 1):
            insight = insights_collection.find_one({"_id": inserted_id})
            print(f"\n{idx}. ID: {inserted_id}")
            print(f"   Pain Point: {insight['pain_point']}")
            print(f"   Segment: {insight['segment']}")
            print(f"   Theme: {insight['theme']}")
            print(f"   Severity: {insight['severity']}")
            print(f"   Sentiment: {insight['sentiment']}")
            print(f"   Quote Length: {len(insight['quote'])} characters")
            if len(insight['quote']) > 150:
                print(f"   [LONG] Long quote detected (will test Show More button)")
            print(f"   Created: {insight['created_at']}")
        
        print("\n" + "-" * 100)
        print(f"\n[OK] Test data ready for testing!")
        print(f"  - Total insights: {len(result.inserted_ids)}")
        print(f"  - Long quote insights (for Show More testing): {sum(1 for i in insights if len(i['quote']) > 150)}")
        print(f"  - Ready to test delete and show more functionality on Insights Library page")
        
        return result.inserted_ids
        
    except Exception as e:
        print(f"[ERROR] Error inserting insights: {e}")
        sys.exit(1)

def main():
    """Main function to run the test data insertion."""
    print("\n" + "=" * 100)
    print("MongoDB Test Data Insertion Script")
    print("=" * 100)
    
    # Connect to MongoDB
    client, db = connect_to_mongodb()
    
    try:
        # Check if insights collection already exists and show count
        insights_collection = db.insights
        current_count = insights_collection.count_documents({})
        print(f"  Current insights in database: {current_count}")
        
        # Create and insert sample insights
        insights = create_sample_insights()
        print(f"\nInserting {len(insights)} sample insights...")
        
        inserted_ids = insert_insights(db, insights)
        
        # Final verification
        final_count = insights_collection.count_documents({})
        print(f"\n[OK] Final insights count in database: {final_count}")
        print("\n" + "=" * 100)
        
    except Exception as e:
        print(f"[ERROR] Unexpected error: {e}")
        sys.exit(1)
    finally:
        client.close()
        print("[OK] MongoDB connection closed\n")

if __name__ == "__main__":
    main()
