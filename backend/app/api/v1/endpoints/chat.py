from fastapi import APIRouter, HTTPException, Depends
from app.api.v1.dependencies import get_current_user, require_trusted_origin

from app.schemas.chat_schema import ChatRequest, ChatResponse
from app.integrations.groq_client import generate_response

router = APIRouter()


@router.post("/chat", response_model=ChatResponse,
             dependencies=[Depends(get_current_user), Depends(require_trusted_origin)])
def chat(request: ChatRequest):

    try:
        ai_response = generate_response(request.prompt)

        return ChatResponse(
            success=True,
            prompt=request.prompt,
            response=ai_response,
            agent="PromptPilot AI"
        )

    except Exception:

        raise HTTPException(
            status_code=500,
            detail="Unable to generate AI response. Please try again."
        )
