from dataclasses import asdict

from fastapi import APIRouter, Depends, Request

from app.auth import get_current_user_id
from app.rate_limit import PAID_TUTOR_LIMIT, limiter
from app.schemas.consultation import ConsultRequest, ConsultResponse
from app.services.consultation.chat import consult

router = APIRouter()


@router.post(
    "/consultation/chat", response_model=ConsultResponse, dependencies=[Depends(get_current_user_id)]
)
@limiter.limit(PAID_TUTOR_LIMIT)
def consultation_chat(request: Request, body: ConsultRequest) -> ConsultResponse:
    """One message of a personal talk. Nothing is saved: the page sends the earlier part along."""
    return ConsultResponse(**asdict(consult(body.message, body.language, body.history)))
