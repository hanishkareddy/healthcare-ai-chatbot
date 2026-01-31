from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from backend.auth import get_current_user
from backend.db import Database
from backend.logger import get_logger

router = APIRouter(prefix="/api/profile", tags=["profile"])
logger = get_logger("Profile")


class BasicInfo(BaseModel):
    full_name: str
    date_of_birth: Optional[str] = None
    gender: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    emergency_contact: Optional[str] = None


class MedicalHistory(BaseModel):
    chronic_conditions: Optional[List[str]] = []
    past_surgeries: Optional[List[str]] = []
    family_history: Optional[List[str]] = []


class Medications(BaseModel):
    current: Optional[List[str]] = []


class Allergies(BaseModel):
    drug_allergies: Optional[str] = ""
    food_allergies: Optional[str] = ""
    environmental: Optional[str] = ""


class Lifestyle(BaseModel):
    smoking: Optional[str] = "never"
    alcohol: Optional[str] = "never"
    exercise: Optional[str] = "none"
    diet: Optional[str] = "balanced"


@router.get("/")
async def get_profile(current_user: dict = Depends(get_current_user)):
    """Get user profile"""
    try:
        db = Database.get_db()
        profiles_collection = db["health_profiles"]

        profile = profiles_collection.find_one(
            {"user_id": current_user["_id"]},
            {"_id": 0}
        )

        if not profile:
            return {
                "user_id": current_user["_id"],
                "email": current_user["email"]
            }

        return profile

    except Exception as e:
        logger.error(f"Error getting profile: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/basic-info")
async def save_basic_info(
        info: BasicInfo,
        current_user: dict = Depends(get_current_user)
):
    """Save basic info"""
    try:
        db = Database.get_db()
        profiles_collection = db["health_profiles"]

        profiles_collection.update_one(
            {"user_id": current_user["_id"]},
            {
                "$set": {
                    "basic_info": info.dict(),
                    "user_id": current_user["_id"]
                }
            },
            upsert=True
        )

        logger.info(f"Saved basic info for {current_user['email']}")
        return {"message": "Basic info saved successfully"}

    except Exception as e:
        logger.error(f"Error saving basic info: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/medical-history")
async def save_medical_history(
        history: MedicalHistory,
        current_user: dict = Depends(get_current_user)
):
    """Save medical history"""
    try:
        db = Database.get_db()
        profiles_collection = db["health_profiles"]

        profiles_collection.update_one(
            {"user_id": current_user["_id"]},
            {"$set": {"medical_history": history.dict()}},
            upsert=True
        )

        return {"message": "Medical history saved successfully"}

    except Exception as e:
        logger.error(f"Error saving medical history: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/medications")
async def save_medications(
        meds: Medications,
        current_user: dict = Depends(get_current_user)
):
    """Save medications"""
    try:
        db = Database.get_db()
        profiles_collection = db["health_profiles"]

        profiles_collection.update_one(
            {"user_id": current_user["_id"]},
            {"$set": {"medications": meds.dict()}},
            upsert=True
        )

        return {"message": "Medications saved successfully"}

    except Exception as e:
        logger.error(f"Error saving medications: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/allergies")
async def save_allergies(
        allergies: Allergies,
        current_user: dict = Depends(get_current_user)
):
    """Save allergies"""
    try:
        db = Database.get_db()
        profiles_collection = db["health_profiles"]

        profiles_collection.update_one(
            {"user_id": current_user["_id"]},
            {"$set": {"allergies": allergies.dict()}},
            upsert=True
        )

        return {"message": "Allergies saved successfully"}

    except Exception as e:
        logger.error(f"Error saving allergies: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/lifestyle")
async def save_lifestyle(
        lifestyle: Lifestyle,
        current_user: dict = Depends(get_current_user)
):
    """Save lifestyle"""
    try:
        db = Database.get_db()
        profiles_collection = db["health_profiles"]

        profiles_collection.update_one(
            {"user_id": current_user["_id"]},
            {"$set": {"lifestyle": lifestyle.dict()}},
            upsert=True
        )

        return {"message": "Lifestyle saved successfully"}

    except Exception as e:
        logger.error(f"Error saving lifestyle: {e}")
        raise HTTPException(status_code=500, detail=str(e))