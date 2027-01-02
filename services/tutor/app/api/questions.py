from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import get_current_user_id, require_self
from app.config import settings
from app.db import get_db
from app.models.verified_question import VerifiedQuestion
from app.rate_limit import PAID_TUTOR_LIMIT, limiter
from app.schemas.questions import (
    AnswerCheckRequest,
    AnswerCheckResponse,
    HintRequest,
    HintResponse,
    MisconceptionOut,
    QuestionSummary,
)
from app.services.adaptive_hints.hint_engine import (
    HINT_LEVEL_NAMES,
    choose_hint_level,
    get_hint_content,
)
from app.services.adaptive_hints.practice_counts import verified_question_counts
from app.services.mastery.evidence import record_attempt, record_hint_event
from app.services.practice.misconceptions import WrongAnswer, diagnose, latest_misconception

router = APIRouter()


def _get_question_or_404(db: Session, question_code: str) -> VerifiedQuestion:
    question = db.execute(
        select(VerifiedQuestion).where(VerifiedQuestion.question_code == question_code)
    ).scalar_one_or_none()
    if question is None:
        raise HTTPException(status_code=404, detail="Question not found")
    return question


@router.get("/questions", response_model=list[QuestionSummary])
def list_questions(db: Session = Depends(get_db)) -> list[QuestionSummary]:
    questions = db.execute(select(VerifiedQuestion)).scalars().all()
    return [
        QuestionSummary(
            question_code=q.question_code,
            topic_id=q.topic_id,
            unit=q.unit,
            question_text=q.question_text,
            difficulty=q.difficulty,
        )
        for q in questions
    ]


@router.get("/questions/{question_code}", response_model=QuestionSummary)
def get_question(question_code: str, db: Session = Depends(get_db)) -> QuestionSummary:
    q = _get_question_or_404(db, question_code)
    return QuestionSummary(
        question_code=q.question_code,
        topic_id=q.topic_id,
        unit=q.unit,
        question_text=q.question_text,
        difficulty=q.difficulty,
    )


@router.post("/questions/{question_code}/hint", response_model=HintResponse)
def request_hint(
    question_code: str,
    request: HintRequest,
    db: Session = Depends(get_db),
    current_user_id: str = Depends(get_current_user_id),
) -> HintResponse:
    require_self(request.student_id, current_user_id)
    q = _get_question_or_404(db, question_code)
    counts = verified_question_counts(db, request.student_id, question_code)
    level = choose_hint_level(counts.attempts, counts.hints_used, request.requested_full_solution)
    record_hint_event(db, request.student_id, question_code, level)
    focus = None
    if settings.misconceptions_for_students:
        focus = latest_misconception(db, request.student_id, question_code=question_code)
    return HintResponse(
        level=level,
        level_name=HINT_LEVEL_NAMES[level],
        content=get_hint_content(q, level),
        misconception=MisconceptionOut.of(focus),
    )


@router.post("/questions/{question_code}/check", response_model=AnswerCheckResponse)
@limiter.limit(PAID_TUTOR_LIMIT)
def check_answer(
    request: Request,
    question_code: str,
    body: AnswerCheckRequest,
    db: Session = Depends(get_db),
    current_user_id: str = Depends(get_current_user_id),
) -> AnswerCheckResponse:
    """Check an answer. A wrong one also goes to the misconception finder when it is turned on
    (one AI call).
    """
    require_self(body.student_id, current_user_id)
    q = _get_question_or_404(db, question_code)
    counts = verified_question_counts(db, body.student_id, question_code)
    attempt = record_attempt(
        db,
        body.student_id,
        q,
        body.submitted_answer,
        counts.hints_used,
        body.time_seconds,
    )
    misconception = None
    if not attempt.correct and settings.misconceptions_for_students:
        correct_answer = f"{q.verified_answer} {q.answer_unit or ''}".strip()
        misconception = diagnose(
            db,
            body.student_id,
            WrongAnswer(q.question_text, correct_answer, body.submitted_answer, q.topic_id, q.unit),
            question_code=q.question_code,
        )
    return AnswerCheckResponse(
        correct=attempt.correct,
        independent_success=attempt.independent_success,
        misconception=MisconceptionOut.of(misconception),
    )
