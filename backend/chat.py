"""
Chat Routes - Complete with Working Delete
"""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
import uuid

from backend.auth import get_current_user
from backend.db import Database
from backend.logger import get_logger

router = APIRouter(prefix="/api/chat", tags=["chat"])
logger = get_logger("Chat")


class ChatMessage(BaseModel):
    message: str
    session_id: Optional[str] = None


class ChatResponse(BaseModel):
    response: str
    session_id: str


# ========================================
# Send Message with User-Specific RAG
# ========================================
@router.post("/message", response_model=ChatResponse)
async def send_message(
        chat_msg: ChatMessage,
        current_user: dict = Depends(get_current_user)
):
    """Send message and get AI response using user's PDFs"""
    try:
        user_id = current_user["_id"]
        user_email = current_user.get("email", "unknown")

        logger.info(f"📩 Message from {user_email}: {chat_msg.message[:50]}...")

        session_id = chat_msg.session_id or str(uuid.uuid4())

        # ✅ Get user-specific RAG system
        from backend.utils.rag import get_user_rag_system

        logger.info(f"🤖 Getting RAG system for user: {user_id}")
        user_rag = get_user_rag_system(user_id)

        # ✅ Query with user's documents
        logger.info(f"💬 Querying RAG with: {chat_msg.message[:100]}...")
        ai_response = user_rag.query(chat_msg.message)
        logger.info(f"✅ Got response: {ai_response[:100]}...")

        # Prepare messages
        user_message = {
            "role": "user",
            "content": chat_msg.message,
            "timestamp": datetime.utcnow().isoformat()
        }

        assistant_message = {
            "role": "assistant",
            "content": ai_response,
            "timestamp": datetime.utcnow().isoformat()
        }

        # ✅ Save to MongoDB
        db = Database.get_db()
        sessions_collection = db["chat_sessions"]

        existing_session = sessions_collection.find_one({
            "session_id": session_id,
            "user_id": user_id
        })

        if existing_session:
            # Update existing
            sessions_collection.update_one(
                {"session_id": session_id, "user_id": user_id},
                {
                    "$push": {
                        "messages": {
                            "$each": [user_message, assistant_message]
                        }
                    },
                    "$set": {"updated_at": datetime.utcnow().isoformat()}
                }
            )
            logger.info(f"✅ Updated session: {session_id}")
        else:
            # Create new
            title = chat_msg.message[:50] + ("..." if len(chat_msg.message) > 50 else "")

            new_session = {
                "session_id": session_id,
                "user_id": user_id,
                "title": title,
                "messages": [user_message, assistant_message],
                "created_at": datetime.utcnow().isoformat(),
                "updated_at": datetime.utcnow().isoformat()
            }

            sessions_collection.insert_one(new_session)
            logger.info(f"✅ Created session: {session_id}")

        return ChatResponse(response=ai_response, session_id=session_id)

    except Exception as e:
        logger.error(f"❌ Chat error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


# ========================================
# Get All Sessions
# ========================================
@router.get("/sessions")
async def get_sessions(current_user: dict = Depends(get_current_user)):
    """Get all sessions for current user"""
    try:
        user_id = current_user["_id"]

        db = Database.get_db()
        sessions_collection = db["chat_sessions"]

        sessions = list(sessions_collection.find(
            {"user_id": user_id},
            {"_id": 0, "session_id": 1, "title": 1, "created_at": 1, "updated_at": 1}
        ).sort("updated_at", -1))

        logger.info(f"✅ Found {len(sessions)} sessions for user {user_id}")

        return sessions

    except Exception as e:
        logger.error(f"❌ Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ========================================
# Get Single Session
# ========================================
@router.get("/session/{session_id}")
async def get_session(session_id: str, current_user: dict = Depends(get_current_user)):
    """Get session with all messages"""
    try:
        user_id = current_user["_id"]

        db = Database.get_db()
        sessions_collection = db["chat_sessions"]

        session = sessions_collection.find_one(
            {"session_id": session_id, "user_id": user_id},
            {"_id": 0}
        )

        if not session:
            raise HTTPException(status_code=404, detail="Session not found")

        return session

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ========================================
# DELETE SESSION - WORKING VERSION
# ========================================
@router.delete("/session/{session_id}")
async def delete_session(session_id: str, current_user: dict = Depends(get_current_user)):
    """Delete a session - MONGODB DELETE"""
    try:
        user_id = current_user["_id"]

        logger.info(f"🗑️ Deleting session {session_id} for user {user_id}")

        # ✅ Get MongoDB connection
        db = Database.get_db()
        sessions_collection = db["chat_sessions"]

        # ✅ Delete from MongoDB
        result = sessions_collection.delete_one({
            "session_id": session_id,
            "user_id": user_id
        })

        logger.info(f"MongoDB delete result: matched={result.deleted_count}")

        if result.deleted_count == 0:
            logger.warning(f"❌ Session not found: {session_id}")
            raise HTTPException(status_code=404, detail="Session not found")

        logger.info(f"✅ Session deleted from MongoDB: {session_id}")

        return {
            "message": "Session deleted successfully",
            "session_id": session_id,
            "deleted": True
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Delete error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))