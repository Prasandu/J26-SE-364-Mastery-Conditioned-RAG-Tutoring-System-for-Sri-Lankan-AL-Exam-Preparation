"""Review mistakes: a student's own wrong answers, tried again with hints and a full solution."""

import logging
from dataclasses import asdict

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from sqlalchemy.orm import Session

from app.auth import get_current_user_id, require_owner_or_404
from app.config import settings
from app.db import get_db
from app.models.flagged_question import FlaggedQuestion
from app.rate_limit import PAID_TUTOR_LIMIT, limiter
from app.schemas.practice import (
    AnswerOptionOut,
    CheckFlaggedAnswerRequest,
    CheckFlaggedAnswerResponse,
    ExplainResponse,
    FlaggedHintResponse,
    FlaggedQuestionResponse,
    FlagQuestionRequest,
    ImportResponse,
    WrongAnswerOut,
)
from app.schemas.questions import MisconceptionOut
from app.security import require_integration_caller
from app.services.adaptive_hints.hint_engine import HINT_LEVEL_NAMES, choose_hint_level
from app.services.adaptive_hints.practice_counts import flagged_question_counts
from app.services.practice.explain import explain_flagged_question
from app.services.practice.flagged_questions import (
    PAPER_WRITTEN,
    NewFlaggedQuestion,
    check_answer,
    create_flagged_question,
    get_flagged_question,
    list_wrong_answers,
    mark_reviewed,
    record_flagged_attempt,
    record_flagged_hint,
    split_options,
)
from app.services.practice.hints import MAX_HINT_LEVEL, HintStatus, generate_flagged_question_hint
from app.services.practice.marked_papers import MarkedPapers, MarkedPapersUnavailableError
from app.services.practice.misconceptions import WrongAnswer, diagnose, flagged_question_focus
from app.services.practice.paper_import import import_wrong_answers
from app.services.teaching.solution import SolutionStatus

logger = logging.getLogger(__name__)
router = APIRouter()

PENDING = "pending"
SOLUTION_LEVEL = 5


def _to_response(f) -> FlaggedQuestionResponse:
    return FlaggedQuestionResponse(
        id=f.id,
        student_id=f.student_id,
        source=f.source,
        question_text=f.question_text,
        topic=f.topic,
        sub_topic=f.sub_topic,
        unit=f.unit,
        concept_id=f.concept_id,
        submitted_answer=f.submitted_answer,
        correct_answer=f.correct_answer,
        status=f.status,
        created_at=f.created_at,
    )


@router.post("/practice/flagged-questions", response_model=FlaggedQuestionResponse)
@limiter.limit("30/minute")
def flag_question(
    request: Request,
    body: FlagQuestionRequest,
    db: Session = Depends(get_db),
    _caller: str = Depends(require_integration_caller),
) -> FlaggedQuestionResponse:
    """Record a question a student got wrong, reported by another component.
    The assessment service does not use it: its marked papers are read by
    POST /practice/import.

    Machine ingestion only: the caller authenticates as a component with its
    X-Integration-Key (app.security.require_integration_caller). An end-user
    token is not accepted here - before, any signed-in student could create
    mistake records for any other student_id. body.student_id is the reporting
    service's claim about whose answer it marked.
    """
    flagged = create_flagged_question(
        db,
        NewFlaggedQuestion(
            student_id=body.student_id,
            source=body.source,
            question_text=body.question_text,
            topic=body.topic,
            sub_topic=body.sub_topic,
            unit=body.unit,
            concept_id=body.concept_id,
            submitted_answer=body.submitted_answer,
            correct_answer=body.correct_answer,
        ),
    )
    return _to_response(flagged)


def _wrong_answer(flagged: FlaggedQuestion) -> WrongAnswerOut:
    question, options = split_options(flagged)
    return WrongAnswerOut(
        id=flagged.id,
        paper=flagged.source_title,
        topic=flagged.topic,
        sub_topic=flagged.sub_topic,
        question_text=question,
        options=[AnswerOptionOut(label=option.label, text=option.text) for option in options],
        written=flagged.source == PAPER_WRITTEN,
        submitted_answer=flagged.submitted_answer,
        correct_answer=None if flagged.status == PENDING else flagged.correct_answer,
        status=flagged.status,
    )


def _own_question(
    flagged_question_id: int,
    db: Session = Depends(get_db),
    current_user_id: str = Depends(get_current_user_id),
) -> FlaggedQuestion:
    flagged = get_flagged_question(db, flagged_question_id)
    if flagged is None:
        raise HTTPException(status_code=404, detail="Flagged question not found")
    require_owner_or_404(flagged.student_id, current_user_id, "Flagged question")
    return flagged


@router.post("/practice/import", response_model=ImportResponse)
@limiter.limit("30/minute")
def import_from_marked_papers(
    request: Request,
    db: Session = Depends(get_db),
    current_user_id: str = Depends(get_current_user_id),
    authorization: str = Header(default=""),
) -> ImportResponse:
    """Bring in the wrong answers of the student's marked papers. No AI call."""
    try:
        with MarkedPapers(authorization) as papers:
            result = import_wrong_answers(db, current_user_id, papers)
    except MarkedPapersUnavailableError as exc:
        logger.warning("the marked papers could not be read: %s", exc)
        raise HTTPException(status_code=503, detail="Your marked papers could not be read just now.") from exc
    return ImportResponse(**asdict(result))


@router.get("/practice/wrong-answers", response_model=list[WrongAnswerOut])
def wrong_answers(
    db: Session = Depends(get_db), current_user_id: str = Depends(get_current_user_id)
) -> list[WrongAnswerOut]:
    """The signed-in student's wrong answers: still to do first, then done."""
    return [_wrong_answer(flagged) for flagged in list_wrong_answers(db, current_user_id)]


@router.post("/practice/flagged-questions/{flagged_question_id}/explain", response_model=ExplainResponse)
@limiter.limit(PAID_TUTOR_LIMIT)
def explain(
    request: Request,
    db: Session = Depends(get_db),
    flagged: FlaggedQuestion = Depends(_own_question),
) -> ExplainResponse:
    """The full solution. It counts as help, and the question stays to do until the student
    answers it right, unless there is nothing to check an answer against.
    """
    solution = explain_flagged_question(db, flagged)
    if flagged.status == PENDING and solution.status is SolutionStatus.SOLVED:
        record_flagged_hint(db, flagged, SOLUTION_LEVEL, HintStatus.FULL_SOLUTION)
        if not flagged.correct_answer:
            mark_reviewed(db, flagged)
    return ExplainResponse(
        solution=solution, correct_answer=flagged.correct_answer, question=_wrong_answer(flagged)
    )


@router.post(
    "/practice/flagged-questions/{flagged_question_id}/check", response_model=CheckFlaggedAnswerResponse
)
@limiter.limit(PAID_TUTOR_LIMIT)
def check(
    request: Request,
    body: CheckFlaggedAnswerRequest,
    db: Session = Depends(get_db),
    flagged: FlaggedQuestion = Depends(_own_question),
) -> CheckFlaggedAnswerResponse:
    """Check a new answer, and mark the question as done when it is right. Only a written
    paper question needs an AI call.
    """
    result = check_answer(flagged, body.submitted_answer)
    misconception = None
    if result.correct is not None:
        record_flagged_attempt(db, flagged, body.submitted_answer, result.correct)
    if result.correct:
        mark_reviewed(db, flagged)
    if result.correct is False and settings.misconceptions_for_students:
        answer = WrongAnswer(
            flagged.question_text,
            flagged.correct_answer,
            body.submitted_answer,
            flagged.concept_id,
            flagged.unit,
        )
        misconception = diagnose(db, flagged.student_id, answer, flagged_question_id=flagged.id)
    return CheckFlaggedAnswerResponse(
        correct=result.correct,
        points_found=result.points.found if result.points else None,
        points_total=result.points.total if result.points else None,
        question=_wrong_answer(flagged),
        misconception=MisconceptionOut.of(misconception),
    )


@router.post("/practice/flagged-questions/{flagged_question_id}/hint", response_model=FlaggedHintResponse)
@limiter.limit(PAID_TUTOR_LIMIT)
def hint(
    request: Request,
    db: Session = Depends(get_db),
    flagged: FlaggedQuestion = Depends(_own_question),
) -> FlaggedHintResponse:
    """The next hint, each one saying a little more (hint_engine.py). Another component's
    question has no hints written by a teacher, so the AI writes them from the books.
    """
    counts = flagged_question_counts(db, flagged.id)
    level = min(choose_hint_level(counts.attempts, counts.hints_used, False), MAX_HINT_LEVEL)
    focus = flagged_question_focus(db, flagged) if settings.misconceptions_for_students else None
    result = generate_flagged_question_hint(db, flagged, level, focus=focus)
    # A failed hint is not counted, so the student does not move up the ladder for nothing.
    if result.status.shown:
        record_flagged_hint(db, flagged, level, result.status)

    return FlaggedHintResponse(
        level=level,
        level_name=HINT_LEVEL_NAMES[level],
        content=result.content,
        more=level < MAX_HINT_LEVEL,
        status=result.status,
        misconception=MisconceptionOut.of(focus),
    )
