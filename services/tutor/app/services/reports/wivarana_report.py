"""The Wivarana ("explanation") report: every question the student got wrong, with the right
answer and how to get it. It is built from what is saved, with no AI call. The student asks
for a missing solution one question at a time (app/services/practice/explain.py).
"""

from collections import defaultdict
from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.models.student_attempt import StudentAttempt
from app.models.verified_question import VerifiedQuestion
from app.schemas.practice import AnswerOptionOut
from app.schemas.reports import (
    MisconceptionSummaryResponse,
    ReportItem,
    TopicCount,
    WivaranaReportResponse,
)
from app.services.practice.explain import saved_solution
from app.services.practice.flagged_questions import list_wrong_answers, split_options
from app.services.practice.misconceptions import student_note, summarize_misconceptions
from app.services.rag.concept_catalog import CONCEPTS

_CONCEPT_NAMES = {concept.concept_id: concept.name for concept in CONCEPTS}


def _paper_items(db: Session, student_id: str) -> list[ReportItem]:
    items = []
    for flagged in list_wrong_answers(db, student_id):
        question, options = split_options(flagged)
        items.append(
            ReportItem(
                flagged_question_id=flagged.id,
                paper=flagged.source_title,
                topic=flagged.topic,
                sub_topic=flagged.sub_topic,
                question_text=question,
                options=[AnswerOptionOut(label=option.label, text=option.text) for option in options],
                your_answers=[flagged.submitted_answer],
                right_answer=flagged.correct_answer,
                solution=saved_solution(flagged),
                done=flagged.status != "pending",
            )
        )
    return items


def _practice_items(db: Session, student_id: str) -> list[ReportItem]:
    """The practice questions. A teacher wrote their steps, so no AI is needed."""
    attempts = db.scalars(
        select(StudentAttempt)
        .where(StudentAttempt.student_id == student_id)
        .order_by(StudentAttempt.created_at, StudentAttempt.id)
    )
    by_code: dict[str, list[StudentAttempt]] = defaultdict(list)
    for attempt in attempts:
        by_code[attempt.question_code].append(attempt)

    items = []
    for question in db.scalars(
        select(VerifiedQuestion)
        .where(VerifiedQuestion.question_code.in_(by_code))
        .order_by(VerifiedQuestion.question_code)
    ):
        tried = by_code[question.question_code]
        wrong = [attempt.submitted_answer for attempt in tried if not attempt.correct]
        if not wrong:
            continue
        items.append(
            ReportItem(
                flagged_question_id=None,
                paper=None,
                topic=_CONCEPT_NAMES.get(question.topic_id, f"Unit {question.unit}"),
                question_text=question.question_text,
                your_answers=list(dict.fromkeys(wrong)),
                right_answer=f"{question.verified_answer} {question.answer_unit or ''}".strip(),
                written_steps=f"{question.concept_text}\n\n{question.worked_steps_text}",
                done=tried[-1].correct,
            )
        )
    return items


def _topic_counts(items: list[ReportItem]) -> list[TopicCount]:
    done: dict[str, list[bool]] = defaultdict(list)
    for item in items:
        done[item.topic].append(item.done)
    counts = [TopicCount(topic=topic, wrong=len(each), done=sum(each)) for topic, each in done.items()]
    return sorted(counts, key=lambda count: (count.done - count.wrong, count.topic))


def build_wivarana_report(db: Session, student_id: str) -> WivaranaReportResponse:
    # sorted keeps the order inside each half, so the newest stays first.
    items = sorted(_paper_items(db, student_id) + _practice_items(db, student_id), key=lambda i: i.done)
    shown = summarize_misconceptions(db, student_id) if settings.misconceptions_for_students else []
    return WivaranaReportResponse(
        generated_at=datetime.now(UTC),
        items=items,
        topics=_topic_counts(items),
        misconceptions=[
            MisconceptionSummaryResponse(
                misconception_id=found.misconception.misconception_id,
                note=student_note(found.misconception),
                tip=found.misconception.tip,
                times=found.times,
            )
            for found in shown
        ],
    )
