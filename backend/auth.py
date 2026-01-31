"""
Authentication Routes - Simplified for Debugging
"""

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from datetime import datetime

try:
    from backend.utils.security import hash_password, verify_password, create_access_token, verify_token
    from backend.db import Database
    from backend.logger import get_logger

    print("✅ All imports successful")
except Exception as e:
    print(f"❌ Import error: {e}")
    raise

# Setup
router = APIRouter(prefix="/api/auth", tags=["authentication"])
logger = get_logger("Auth")
security = HTTPBearer()


# Models (defined here to avoid import issues)
class UserSignUp(BaseModel):
    username: str
    email: EmailStr
    password: str


class UserSignIn(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# Signup
@router.post("/signup", response_model=Token)
async def signup(user: UserSignUp):
    """User signup"""
    try:
        logger.info(f"Signup attempt: {user.email}")

        # Validate
        if len(user.password) < 8 or len(user.password) > 72:
            raise HTTPException(
                status_code=400,
                detail="Password must be 8-72 characters"
            )

        # Database
        db = Database.get_db()
        users = db["users"]

        # Check existing
        if users.find_one({"email": user.email}):
            raise HTTPException(status_code=400, detail="Email already registered")

        if users.find_one({"username": user.username}):
            raise HTTPException(status_code=400, detail="Username already taken")

        # Create user
        user_doc = {
            "username": user.username,
            "email": user.email,
            "hashed_password": hash_password(user.password),
            "created_at": datetime.utcnow(),
            "is_active": True
        }

        result = users.insert_one(user_doc)
        logger.info(f"✅ User created: {user.email}")

        # Token
        token = create_access_token({"sub": user.email})
        return Token(access_token=token)

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Signup error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Signup failed: {str(e)}")


# Signin
@router.post("/signin", response_model=Token)
async def signin(user: UserSignIn):
    """User signin"""
    try:
        logger.info(f"Signin attempt: {user.email}")

        # Database
        db = Database.get_db()
        users = db["users"]

        # Find user
        db_user = users.find_one({"email": user.email})
        if not db_user:
            raise HTTPException(status_code=401, detail="Invalid credentials")

        # Verify password
        if not verify_password(user.password, db_user["hashed_password"]):
            raise HTTPException(status_code=401, detail="Invalid credentials")

        # Token
        token = create_access_token({"sub": user.email})
        logger.info(f"✅ User signed in: {user.email}")

        return Token(access_token=token)

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Signin error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Signin failed: {str(e)}")


# Get current user
async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get authenticated user"""
    try:
        token = credentials.credentials
        logger.debug(f"Authenticating token: {token[:20]}...")

        # Verify
        email = verify_token(token)
        if not email:
            raise HTTPException(status_code=401, detail="Invalid token")

        # Get user
        db = Database.get_db()
        user = db["users"].find_one({"email": email})

        if not user:
            raise HTTPException(status_code=401, detail="User not found")

        # Convert ObjectId
        user["_id"] = str(user["_id"])

        logger.debug(f"✅ Authenticated: {email}")
        return user

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Auth error: {e}", exc_info=True)
        raise HTTPException(status_code=401, detail="Authentication failed")


# Test endpoint
@router.get("/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    """Get current user"""
    return {
        "username": current_user["username"],
        "email": current_user["email"],
        "created_at": current_user["created_at"]
    }


print("✅ Auth routes loaded successfully")