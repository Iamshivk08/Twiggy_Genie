from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from backend.app.services.chatbot import chat_with_gemini

router = APIRouter(
    prefix="/api/chat",
    tags=["AI Chatbot"]
)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1)


@router.post("/")
def chat(request: ChatRequest):

    try:
        reply = chat_with_gemini(request.message)

        if reply.startswith("AI service error:"):
            raise HTTPException(
                status_code=502,
                detail=reply
            )

        return {
            "message": request.message,
            "reply": reply
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )