"""
DiscoveryOS FastAPI Backend - Main Application
Transforms raw qualitative research into actionable product intelligence.
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import logging

from database import connect_db, disconnect_db

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


# Lifespan context manager for startup/shutdown
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage app startup and shutdown."""
    # Startup
    logger.info("🚀 Starting DiscoveryOS backend...")
    await connect_db()
    yield
    # Shutdown
    logger.info("🛑 Shutting down DiscoveryOS backend...")
    await disconnect_db()


# Create FastAPI app with lifespan
app = FastAPI(
    title="DiscoveryOS API",
    description="Product Discovery & User Research Intelligence Platform",
    version="0.1.0",
    lifespan=lifespan
)

# CORS middleware (hackathon mode: allow all origins)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Import and include routers
from routes import ingest, themes, insights, query, brief, transcribe

app.include_router(ingest.router, prefix="/api", tags=["ingest"])
app.include_router(themes.router, prefix="/api", tags=["themes"])
app.include_router(insights.router, prefix="/api", tags=["insights"])
app.include_router(query.router, prefix="/api", tags=["query"])
app.include_router(brief.router, prefix="/api", tags=["brief"])
app.include_router(transcribe.router, prefix="/api", tags=["transcribe"])




# Health check endpoint
@app.get("/")
async def root():
    """Health check and app info."""
    return {
        "status": "ok",
        "app": "DiscoveryOS",
        "version": "0.1.0"
    }


@app.get("/api/health")
async def health():
    """API health check."""
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)