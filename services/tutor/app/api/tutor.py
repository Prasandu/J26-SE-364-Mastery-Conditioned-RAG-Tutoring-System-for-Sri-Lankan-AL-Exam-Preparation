from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.auth import get_current_user_id
from app.db import get_db
from app.rate_limit import PAID_TUTOR_LIMIT, limiter
from app.schemas.tutor import (
    AskRawRequest,
    AskRawResponse,
    AskRequest,
    AskResponse,
    BookQuoteOut,
    Citation,
    PrerequisiteRecapOut,
)
from app.security import require_raw_tutor_enabled
from app.services.rag.retrieval import RetrievedChunk
from app.services.tutoring.grounded_answer import answer_question
from app.services.tutoring.llm_adapter import get_llm_provider

router = APIRouter()

SYSTEM_PROMPT = (
    "You are a Chemistry tutor for Sri Lankan G.C.E. Advanced Level students. "
    "Answer clearly and keep chemical formulas, units and symbols accurate."
)


@router.post(
    "/tutor/ask-raw",
    response_model=AskRawResponse,
    dependencies=[Depends(require_raw_tutor_enabled), Depends(get_current_user_id)],
)
@limiter.limit(PAID_TUTOR_LIMIT)
def ask_raw(request: Request, body: AskRawRequest) -> AskRawResponse:
    """Ungrounded development-only comparison against /tutor/ask: 404 unless
    ENABLE_RAW_TUTOR=true (refused in production), and signed-in callers only."""
    provider = get_llm_provider()
    try:
        answer = provider.generate_response(SYSTEM_PROMPT, body.question)
    except Exception:
        answer = "The AI service is temporarily unavailable. Please try again in a moment."
    return AskRawResponse(answer=answer)


def _citation(chunk: RetrievedChunk) -> Citation:
    return Citation(
        document_title=chunk.document_title,
        unit=chunk.unit,
        section=chunk.section,
        page_number=chunk.page_number,
    )


@router.post("/tutor/ask", response_model=AskResponse)
@limiter.limit(PAID_TUTOR_LIMIT)
def ask(
    request: Request,
    body: AskRequest,
    db: Session = Depends(get_db),
    current_user_id: str = Depends(get_current_user_id),
) -> AskResponse:
    """Answer from the NIE books only, with the pages it used. `status` says how well the
    books match: the exact answer, the closest material, or why there is no answer. Adds a
    short recap of weak prerequisites, from the signed-in student's own practice.
    """
    result = answer_question(
        db,
        body.question,
        body.language,
        concise=body.concise,
        whiteboard=body.whiteboard,
        learner_level=body.learner_level,
        student_id=current_user_id,
        history=body.history,
    )
    quote = result.quote
    recaps = [
        PrerequisiteRecapOut(concept_id=r.concept_id, name=r.name, unit=r.unit, mastery=round(r.p_known, 2))
        for r in result.recaps
    ]
    return AskResponse(
        answer=result.answer,
        status=result.status,
        citations=[_citation(chunk) for chunk in result.citations],
        grounded=result.grounded,
        book_quote=BookQuoteOut(text=quote.text, page=_citation(quote.page)) if quote else None,
        whiteboard=result.whiteboard,
        prerequisite_recaps=recaps,
    )
