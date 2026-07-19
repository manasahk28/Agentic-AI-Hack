"""
Async MongoDB connection using Motor.
Module-level client initialization for connection pooling.
"""

import os
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from dotenv import load_dotenv

load_dotenv()

# Module-level client instance (initialized once)
_client: AsyncIOMotorClient = None
_db: AsyncIOMotorDatabase = None


async def connect_db() -> None:
    """Initialize MongoDB connection on startup."""
    global _client, _db
    mongodb_uri = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
    mongodb_db = os.getenv("MONGODB_DB", "discoveryos")
    
    # Add connection timeout parameters to avoid DNS hanging
    # serverSelectionTimeoutMS: max time to wait for server selection (10 seconds)
    # connectTimeoutMS: max time for initial connection (10 seconds)
    connection_params = {
        "serverSelectionTimeoutMS": 10000,
        "connectTimeoutMS": 10000,
        "socketTimeoutMS": 10000,
    }
    
    try:
        _client = AsyncIOMotorClient(mongodb_uri, **connection_params)
        _db = _client[mongodb_db]
        
        # Verify connection with timeout
        await _db.command("ping")
        print(f"[OK] Connected to MongoDB: {mongodb_db}")
    except Exception as e:
        print(f"[ERROR] Failed to connect to MongoDB: {e}")
        raise


async def disconnect_db() -> None:
    """Close MongoDB connection on shutdown."""
    global _client
    if _client:
        _client.close()
        print("[OK] Disconnected from MongoDB")


async def get_db() -> AsyncIOMotorDatabase:
    """Return the database instance."""
    if _db is None:
        raise RuntimeError("Database not initialized. Call connect_db() first.")
    return _db
