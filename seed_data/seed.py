#!/usr/bin/env python3
"""
Seed script for DiscoveryOS - loads sample customer feedback into the database.

Usage:
    python seed.py                  # Load all 20 items
    python seed.py --clear          # Clear all insights before seeding
    python seed.py --count 5        # Load only 5 items
"""

import json
import sys
import os
from datetime import datetime, timedelta
from pathlib import Path
import argparse
import subprocess

# Add parent directory to path to import from main
sys.path.insert(0, str(Path(__file__).parent.parent))

# Fix Windows console encoding for emoji
import io
if sys.platform == 'win32':
    # Redirect stdout to handle emoji on Windows
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

try:
    import requests
    from requests.exceptions import RequestException
except ImportError:
    print("Error: requests module not found. Install with: pip install requests")
    sys.exit(1)


def load_transcripts():
    """Load transcripts from JSON file."""
    json_path = Path(__file__).parent / 'transcripts.json'
    with open(json_path, 'r') as f:
        data = json.load(f)
    return data['items']


def clear_database(api_url):
    """Clear all insights from the database."""
    try:
        # This would need a dedicated API endpoint
        # For now, we'll just skip this unless backend implements it
        print("⚠️  Database clearing not implemented yet (would need dedicated API endpoint)")
        return True
    except RequestException as e:
        print(f"❌ Error clearing database: {e}")
        return False


def ingest_item(api_url, item):
    """Ingest a single item into the system."""
    try:
        payload = {
            'source_text': item['content'],
            'source_type': item['source_type'],
            'segment': item.get('segment', 'free'),
            'fake_date_offset_days': item.get('fake_date_offset_days', 0),
        }
        
        response = requests.post(
            f"{api_url}/ingest",
            json=payload,
            timeout=30
        )
        
        if response.status_code == 200:
            data = response.json()
            insight_count = len(data.get('insights', []))
            return True, insight_count
        else:
            error_msg = response.text or f"Status {response.status_code}"
            return False, error_msg
            
    except RequestException as e:
        return False, str(e)


def main():
    parser = argparse.ArgumentParser(
        description='Seed DiscoveryOS with sample customer feedback'
    )
    parser.add_argument(
        '--clear',
        action='store_true',
        help='Clear all existing insights before seeding'
    )
    parser.add_argument(
        '--count',
        type=int,
        default=None,
        help='Load only N items (default: all)'
    )
    parser.add_argument(
        '--api-url',
        type=str,
        default='http://localhost:8000/api',
        help='Backend API URL (default: http://localhost:8000/api)'
    )
    
    args = parser.parse_args()
    
    # Check if backend is running
    try:
        response = requests.get(f"{args.api_url}/stats", timeout=5)
        if response.status_code != 200:
            print(f"❌ Backend not responding properly at {args.api_url}")
            print("   Make sure the backend is running: python main.py")
            sys.exit(1)
    except RequestException:
        print(f"❌ Cannot connect to backend at {args.api_url}")
        print("   Make sure the backend is running: python main.py")
        sys.exit(1)
    
    # Load transcripts
    try:
        items = load_transcripts()
    except FileNotFoundError:
        print("❌ transcripts.json not found in seed_data/ directory")
        sys.exit(1)
    except json.JSONDecodeError as e:
        print(f"❌ Invalid JSON in transcripts.json: {e}")
        sys.exit(1)
    
    # Limit count if specified
    if args.count:
        items = items[:args.count]
    
    total_items = len(items)
    total_insights = 0
    successful = 0
    failed = 0
    
    print(f"\n🌱 Seeding {total_items} customer feedback items...")
    print(f"   API: {args.api_url}\n")
    
    # Clear if requested
    if args.clear:
        print("🗑️  Clearing existing insights...")
        if not clear_database(args.api_url):
            print("   Proceeding anyway...\n")
    
    # Ingest each item
    for idx, item in enumerate(items, 1):
        source_type = item['source_type'].capitalize()
        segment = item['segment'].upper()
        
        success, result = ingest_item(args.api_url, item)
        
        if success:
            insight_count = result
            total_insights += insight_count
            successful += 1
            print(f"   ✓ [{idx}/{total_items}] {source_type:12} | {segment:10} | {insight_count} insights")
        else:
            failed += 1
            print(f"   ✗ [{idx}/{total_items}] {source_type:12} | {segment:10} | Error: {result}")
    
    # Summary
    print(f"\n" + "="*60)
    print(f"📊 Seed Complete!")
    print(f"   ✓ Successfully ingested: {successful}/{total_items} items")
    print(f"   📈 Total insights extracted: {total_insights}")
    if failed > 0:
        print(f"   ⚠️  Failed: {failed} items")
    print(f"="*60 + "\n")
    
    # Exit code
    sys.exit(0 if failed == 0 else 1)


if __name__ == '__main__':
    main()
