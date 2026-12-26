from fastapi import APIRouter, Header, HTTPException, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field

from backend.app.database import get_db
from backend.app.models.user import User
from backend.app.routers.dishes import load_dishes
from backend.app.services.recommendation import recommend_dishes

import hashlib

router = APIRouter(
    prefix="/api/recommendations",
    tags=["Recommendations"]
)


class RecommendationRequest(BaseModel):
    budget: float | None = Field(default=None, gt=0)


@router.post("/")
def get_recommendations(
    request: RecommendationRequest,
    x_auth_token: str = Header(...),
    db: Session = Depends(get_db)
):

    token_hash = hashlib.sha256(
        x_auth_token.encode()
    ).hexdigest()

    user = db.query(User).filter(
        User.token_hash == token_hash
    ).first()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid authentication token"
        )

    dishes = load_dishes()

    budget = request.budget if request.budget is not None else user.budget

    recommended = recommend_dishes(
        dishes=dishes,
        diet=user.diet,
        allergens=user.allergens or [],
        budget=budget
    )

    return {
        "user_id": user.id,
        "diet": user.diet,
        "budget": budget,
        "count": len(recommended),
        "recommendations": recommended
    }