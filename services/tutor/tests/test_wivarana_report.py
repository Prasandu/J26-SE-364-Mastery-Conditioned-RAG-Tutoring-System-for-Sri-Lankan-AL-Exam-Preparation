"""The Wivarana report: every wrong answer with the right one. In-memory database, no AI."""

from collections.abc import Iterator
from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.config import settings
from app.db import get_db
from app.main import app
from app.models import FlaggedQuestion, MisconceptionEvent, StudentAttempt, VerifiedQuestion
from app.services.practice.flagged_questions import PAPER_MCQ
from app.services.teaching.solution import Solution, SolutionStatus
from tests.memory_db import memory_session

STUDENT = "student-a"
URL = f"/api/v1/students/{STUDENT}/wivarana-report"
START = datetime(2027, 1, 1, 9, 0, tzinfo=UTC)

client = TestClient(app)


@pytest.fixture
def db(monkeypatch: pytest.MonkeyPatch) -> Iterator[Session]:
    monkeypatch.setattr(settings, "misconceptions_for_students", False)
    with memory_session([FlaggedQuestion, MisconceptionEvent, StudentAttempt, VerifiedQuestion]) as session:
        app.dependency_overrides[get_db] = lambda: session
        yield session
        app.dependency_overrides.pop(get_db, None)


def _flagged(**changes) -> FlaggedQuestion:
    values = {
        "student_id": STUDENT,
        "source": PAPER_MCQ,
        "source_title": "Model paper 1",
        "question_text": "How many moles are in 9 g of water?\n(1) 0.5\n(2) 2",
        "topic": "Chemical Calculations",
        "submitted_answer": "2",
        "correct_answer": "1",
        "status": "pending",
    }
    return FlaggedQuestion(**{**values, **changes})


def _practice_question() -> VerifiedQuestion:
    return VerifiedQuestion(
        question_code="CHEM-U3-Q004",
        topic_id="U03-MOLARITY",
        unit="3",
        question_text="0.02 mol of NaOH in 250 cm3. Find the concentration.",
        difficulty="easy",
        verified_answer="0.08",
        answer_unit="mol dm-3",
        hint_text="hint",
        concept_text="Use c = n / V.",
        guided_question_text="guided",
        worked_steps_text="0.02 / 0.25 = 0.08",
        full_solution_text="0.08 mol dm-3",
    )


def _attempt(answer: str, correct: bool, minutes: int) -> StudentAttempt:
    return StudentAttempt(
        student_id=STUDENT,
        question_code="CHEM-U3-Q004",
        submitted_answer=answer,
        correct=correct,
        hints_used=0,
        independent_success=False,
        created_at=START + timedelta(minutes=minutes),
    )


def _save(db: Session, *rows) -> None:
    db.add_all(rows)
    db.commit()


def test_with_nothing_wrong_the_report_is_empty(db: Session):
    report = client.get(URL).json()
    assert (report["items"], report["topics"], report["misconceptions"]) == ([], [], [])


def test_a_wrong_paper_answer_has_the_right_one_beside_it(db: Session):
    _save(db, _flagged(), _flagged(student_id="someone-else"))
    [item] = client.get(URL).json()["items"]
    assert item["question_text"] == "How many moles are in 9 g of water?"
    assert item["options"][0] == {"label": "1", "text": "0.5"}
    assert (item["your_answers"], item["right_answer"], item["done"]) == (["2"], "1", False)
    assert (item["paper"], item["solution"]) == ("Model paper 1", None)


def test_a_saved_solution_is_shown(db: Session):
    solution = Solution(status=SolutionStatus.SOLVED, answer="0.5 mol", option=1)
    _save(db, _flagged(explanation_text=solution.model_dump_json()), _flagged(explanation_text="old text"))
    items = client.get(URL).json()["items"]
    assert [item["solution"] and item["solution"]["answer"] for item in items] == [None, "0.5 mol"]


def test_a_wrong_practice_answer_has_the_teachers_steps(db: Session):
    _save(db, _practice_question(), _attempt("8", False, 1), _attempt("2", False, 2), _attempt("8", False, 3))
    [item] = client.get(URL).json()["items"]
    assert item["topic"] == "Molarity"
    assert (item["your_answers"], item["right_answer"]) == (["8", "2"], "0.08 mol dm-3")
    assert item["written_steps"] == "Use c = n / V.\n\n0.02 / 0.25 = 0.08"
    assert (item["flagged_question_id"], item["done"]) == (None, False)


def test_answered_right_since_means_done(db: Session):
    _save(db, _practice_question(), _attempt("8", False, 1), _attempt("0.08", True, 2))
    assert client.get(URL).json()["items"][0]["done"] is True


def test_a_practice_question_never_answered_wrong_is_left_out(db: Session):
    _save(db, _practice_question(), _attempt("0.08", True, 1))
    assert client.get(URL).json()["items"] == []


def test_the_topic_with_the_most_left_to_do_comes_first(db: Session):
    _save(
        db,
        _flagged(topic="Bonding", status="reviewed"),
        _flagged(topic="Bonding"),
        _flagged(topic="Kinetics"),
        _flagged(topic="Kinetics"),
        _flagged(topic="Equilibrium", status="reviewed"),
    )
    report = client.get(URL).json()
    assert report["topics"] == [
        {"topic": "Kinetics", "wrong": 2, "done": 0},
        {"topic": "Bonding", "wrong": 2, "done": 1},
        {"topic": "Equilibrium", "wrong": 1, "done": 1},
    ]
    assert [item["done"] for item in report["items"]] == [False, False, False, True, True]


@pytest.mark.parametrize("shown", [True, False])
def test_misconceptions_are_in_the_report_only_when_turned_on(
    db: Session, monkeypatch: pytest.MonkeyPatch, shown: bool
):
    monkeypatch.setattr(settings, "misconceptions_for_students", shown)
    event = MisconceptionEvent(student_id=STUDENT, submitted_answer="8", misconception_id="MC-U03-03")
    _save(db, event)
    found = client.get(URL).json()["misconceptions"]
    assert [m["misconception_id"] for m in found] == (["MC-U03-03"] if shown else [])


def test_another_students_report_is_refused(db: Session, monkeypatch: pytest.MonkeyPatch):
    from app.auth import get_current_user_id

    monkeypatch.setitem(app.dependency_overrides, get_current_user_id, lambda: "student-b")
    assert client.get(URL).status_code == 403
