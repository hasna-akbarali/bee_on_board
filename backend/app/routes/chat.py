from fastapi import APIRouter

from ..ai import chat_rag
from ..models import ChatRequest, ChatResponse
from ..vectorstore import get_chroma_client

router = APIRouter()


@router.post("", response_model=ChatResponse)
async def chat_endpoint(body: ChatRequest):
    """Answer a question about the session's onboarding materials."""
    chroma = get_chroma_client()
    answer = await chat_rag(body.session_id, body.message, chroma)
    return ChatResponse(answer=answer)
