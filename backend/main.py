"""
Healthcare Chatbot with RAG - Main Application
Production Ready with Complete Session Management
"""

# ========================================
# Load Environment Variables FIRST
# ========================================
from dotenv import load_dotenv

load_dotenv()

import os
import sys

# Add project root to path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

# ========================================
# FastAPI Imports
# ========================================
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from fastapi.middleware.cors import CORSMiddleware

# ========================================
# Backend Imports
# ========================================
from backend.logger import get_logger
from backend.db import Database
from backend.auth import router as auth_router
from backend.chat import router as chat_router
from backend.profile_routes import router as profile_router
from backend.pdf_routes import router as pdf_router

logger = get_logger("Main")

# ========================================
# Create FastAPI App
# ========================================
app = FastAPI(
    title="Healthcare Chatbot API",
    description="AI-powered healthcare chatbot with RAG",
    version="2.0.0"
)

# ========================================
# CORS Middleware
# ========================================
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ========================================
# Static Files and Templates
# ========================================
app.mount("/static", StaticFiles(directory="frontend/static"), name="static")
templates = Jinja2Templates(directory="frontend/templates")

# ========================================
# Include Routers
# ========================================
app.include_router(auth_router)
app.include_router(chat_router)
app.include_router(profile_router)
app.include_router(pdf_router)


# ========================================
# Startup Event
# ========================================
@app.on_event("startup")
async def startup_event():
    """Initialize database on startup"""
    logger.info("🚀 Healthcare Chatbot starting...")

    # Connect to database
    try:
        Database.connect()
        logger.info("✅ Database connected")
    except Exception as e:
        logger.error(f"❌ Database connection failed: {e}")

    logger.info("✅ Application ready")


# ========================================
# Shutdown Event
# ========================================
@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown"""
    logger.info("👋 Shutting down...")
    Database.close()


# ========================================
# Routes
# ========================================
@app.get("/")
async def root():
    """Redirect to signin"""
    return RedirectResponse(url="/signin")


@app.get("/signin")
async def signin_page(request: Request):
    """Sign-in page"""
    return templates.TemplateResponse("signin.html", {"request": request})


@app.get("/signup")
async def signup_page(request: Request):
    """Sign-up page"""
    return templates.TemplateResponse("signup.html", {"request": request})


@app.get("/chat")
async def chat_page(request: Request):
    """Chat page"""
    return templates.TemplateResponse("chat.html", {"request": request})


@app.get("/profile")
async def profile_page(request: Request):
    """Profile page"""
    return templates.TemplateResponse("profile.html", {"request": request})


@app.get("/health")
async def health_check():
    """Health check"""
    return {"status": "healthy", "version": "2.0.0"}


# ========================================
# Run Application
# ========================================
if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT", 8000))

    uvicorn.run(
        "backend.main:app",
        host="0.0.0.0",
        port=port,
        reload=True,
        log_level="info"
    )