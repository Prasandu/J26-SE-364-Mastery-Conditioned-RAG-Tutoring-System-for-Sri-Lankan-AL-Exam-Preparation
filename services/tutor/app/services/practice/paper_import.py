"""Brings the wrong answers of a student's marked papers into Review mistakes.

Each question is looked at once, in the latest attempt where its marking is finished. A wrong
answer becomes a row. When a later attempt gets the same question wrong again, its row is
opened again with the new answer. Nothing changes in the assessment service.
"""

import logging
import re
from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.flagged_question import FlaggedQuestion
from app.services.practice.flagged_questions import PAPER_MCQ, PAPER_WRITTEN
from app.services.practice.marked_papers import (
    AnsweredQuestion,
    Attempt,
    MarkedPapers,
    MarkedPapersUnavailableError,
    Paper,
    PaperQuestion,
    Topic,
)

logger = logging.getLogger(__name__)

NO_TOPIC = "Chemistry"
PAPERS_AT_ONCE = 4
DECIDED = {"awarded", "not_awarded"}
# How the assessment service words the result of an MCQ. Some papers accept "4/5".
_MCQ_KEY_RE = re.compile(r"correct option is ([\w/]+)")
_UNIT_RE = re.compile(r"^U0?(\d+)")


@dataclass(frozen=True)
class WrongOnPaper:
    attempt_id: str
    paper_id: int
    question: AnsweredQuestion

    @property
    def source_ref(self) -> str:
        return f"question:{self.question.question_id}"


@dataclass(frozen=True)
class ImportResult:
    added: int  # new ones, and ones opened again
    # Wrong answers this service has no words for: the paper is only a PDF, or the answer is a
    # drawing. The page tells the student to use Worked steps with a photo.
    cannot_show: int
    not_read: int  # their paper could not be read this time; the next visit tries again


def latest_wrong_answers(attempts: list[Attempt]) -> list[WrongOnPaper]:
    """attempts must be newest first."""
    seen: set[int] = set()
    wrong = []
    for attempt in attempts:
        for question in attempt.questions:
            statuses = {point.status for point in question.points}
            decided = question.answer is not None and bool(statuses) and statuses <= DECIDED
            if not decided or question.question_id in seen:
                continue
            seen.add(question.question_id)
            if "not_awarded" in statuses:
                wrong.append(WrongOnPaper(attempt.id, attempt.paper_id, question))
    return wrong


def _own_wording(question: PaperQuestion) -> str:
    lines = [question.text.strip()]
    if question.table:
        lines += [" | ".join(row) for row in (question.table.headers, *question.table.rows) if row]
    return "\n".join(line for line in lines if line)


def _wordings(questions: list[PaperQuestion], before: str = "") -> Iterator[tuple[PaperQuestion, str]]:
    """Every question and part, each with its full wording: what comes before it, then itself."""
    for question in questions:
        own = _own_wording(question)
        if before and own:
            own = f"{question.label} {own}"
        full = "\n".join(part for part in (before, own) if part)
        yield question, full if question.text.strip() else ""
        yield from _wordings(question.sub_questions, full)


def _one_line(text: str) -> str:
    return " ".join(text.split())


def _topic_names(question: PaperQuestion, topics: dict[str, Topic]) -> dict[str, str | None]:
    """A topic code is a unit such as U03, or a part of one such as U03_5."""
    topic = next((topics[code] for code in question.topics if code in topics), None)
    if topic is None:
        return {"topic": NO_TOPIC, "sub_topic": None, "unit": None}
    parent = next((t for t in topics.values() if t.id == topic.parent_id), None)
    unit = _UNIT_RE.match(topic.code)
    return {
        "topic": (parent or topic).name[:200],
        "sub_topic": topic.name[:200] if parent else None,
        "unit": unit[1] if unit else None,
    }


def _answers(question: AnsweredQuestion) -> dict[str, str | None] | None:
    """What the student gave and what was right, or None when the answer is only a drawing."""
    missed = [point for point in question.points if point.status == "not_awarded"]
    if question.answer.mcq_option:
        key = _MCQ_KEY_RE.search(missed[0].evidence or "")
        return {
            "source": PAPER_MCQ,
            "submitted_answer": question.answer.mcq_option,
            "correct_answer": key[1] if key else None,
        }
    if not (question.answer.text or "").strip():
        return None
    return {
        "source": PAPER_WRITTEN,
        "submitted_answer": question.answer.text.strip(),
        "correct_answer": "\n".join(f"- {_one_line(point.description)}" for point in missed),
    }


def _row_values(
    found: WrongOnPaper, paper: Paper | None, topics: dict[str, Topic]
) -> dict[str, str | None] | None:
    """What to save for one wrong answer, or None when there are no words to show."""
    if paper is None:
        return None
    answers = _answers(found.question)
    everything = (pair for section in paper.sections for pair in _wordings(section.questions))
    question, wording = next(
        (pair for pair in everything if pair[0].id == found.question.question_id), (None, "")
    )
    if question is None or not wording or answers is None:
        return None
    options = [f"({option.label}) {_one_line(option.text)}" for option in question.options or []]
    return {
        "question_text": "\n".join([wording, *options]),
        "source_title": paper.title[:300],
        "source_attempt_id": found.attempt_id,
        **_topic_names(question, topics),
        **answers,
    }


def _save(
    db: Session, student_id: str, wrong: list[WrongOnPaper], paper: Paper | None, topics: dict[str, Topic]
) -> int:
    """Saves the wrong answers of one paper, and says how many could be shown."""
    refs = [found.source_ref for found in wrong]
    rows = db.scalars(
        select(FlaggedQuestion).where(
            FlaggedQuestion.student_id == student_id, FlaggedQuestion.source_ref.in_(refs)
        )
    )
    known = {row.source_ref: row for row in rows}
    added = 0
    for found in wrong:
        values = _row_values(found, paper, topics)
        if values is None:
            continue
        row = known.get(found.source_ref)
        if row is None:
            row = FlaggedQuestion(student_id=student_id, source_ref=found.source_ref)
            db.add(row)
        for name, value in values.items():
            setattr(row, name, value)
        row.status = "pending"
        row.explanation_text = None
        added += 1
    try:
        db.commit()
    except IntegrityError:
        # Another tab brought in the same answers a moment ago.
        db.rollback()
        logger.info("the wrong answers were already brought in")
        return 0
    return added


def _new_by_paper(
    db: Session, student_id: str, attempts: list[Attempt]
) -> tuple[dict[int, list[WrongOnPaper]], int]:
    """The wrong answers that are not saved yet, oldest paper first, and how many are only a drawing."""
    saved = dict(
        db.execute(
            select(FlaggedQuestion.source_ref, FlaggedQuestion.source_attempt_id).where(
                FlaggedQuestion.student_id == student_id, FlaggedQuestion.source_ref.is_not(None)
            )
        ).all()
    )
    db.commit()  # gives the connection back: reading the papers can take a minute
    by_paper: dict[int, list[WrongOnPaper]] = {}
    drawings = 0
    for found in reversed(latest_wrong_answers(attempts)):
        if saved.get(found.source_ref) == found.attempt_id:
            continue
        if _answers(found.question) is None:
            drawings += 1
        else:
            by_paper.setdefault(found.paper_id, []).append(found)
    return by_paper, drawings


def import_wrong_answers(db: Session, student_id: str, papers: MarkedPapers) -> ImportResult:
    """Each paper is saved by itself, so one that cannot be read does not hold back the others."""
    by_paper, cannot_show = _new_by_paper(db, student_id, papers.attempts())
    if not by_paper:
        return ImportResult(added=0, cannot_show=cannot_show, not_read=0)
    added = not_read = 0
    with ThreadPoolExecutor(max_workers=PAPERS_AT_ONCE) as pool:
        topics_asked = pool.submit(papers.topics)
        asked = {paper_id: pool.submit(papers.paper, paper_id) for paper_id in by_paper}
        try:
            topics = {topic.code: topic for topic in topics_asked.result()}
        except MarkedPapersUnavailableError as exc:
            logger.warning("the topics could not be read: %s", exc)
            topics = {}
        for paper_id, wrong in by_paper.items():
            try:
                paper = asked[paper_id].result()
            except MarkedPapersUnavailableError as exc:
                logger.warning("a marked paper could not be read: %s", exc)
                not_read += len(wrong)
                continue
            shown = _save(db, student_id, wrong, paper, topics)
            added += shown
            cannot_show += len(wrong) - shown
    return ImportResult(added=added, cannot_show=cannot_show, not_read=not_read)
