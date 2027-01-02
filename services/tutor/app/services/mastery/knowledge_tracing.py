"""Per-concept mastery from practice history, by Bayesian Knowledge Tracing (BKT).

BKT (Corbett and Anderson, 1995) keeps, for each concept, the probability that the
student knows it, and updates it after every answer. Evidence comes from two places:
verified question attempts (the question's topic_id is its concept) and Review Mistakes
questions that carry a concept_id (the wrong answer that flagged it, then re-attempts).

A correct answer given after hints is not treated as proof of knowing: it moves no
evidence either way and only counts as a learning step. This follows the project's rule
that assisted success is not independent mastery.
"""

from dataclasses import dataclass
from datetime import datetime
from enum import Enum

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.flagged_practice import FlaggedAttempt, FlaggedHintEvent
from app.models.flagged_question import FlaggedQuestion
from app.models.student_attempt import StudentAttempt
from app.models.verified_question import VerifiedQuestion


@dataclass(frozen=True)
class BktParams:
    """Common textbook starting values, not fitted to this project's data yet."""

    p_init: float = 0.3  # knows it before any practice
    p_learn: float = 0.15  # learns it at each practice step
    p_slip: float = 0.1  # knows it but answers wrongly
    p_guess: float = 0.2  # does not know it but answers correctly


DEFAULT_PARAMS = BktParams()

# Below this, a concept with evidence is treated as not yet mastered.
WEAK_BELOW = 0.6


class Outcome(Enum):
    CORRECT = "correct"  # correct with no hints
    WRONG = "wrong"
    ASSISTED = "assisted"  # correct after hints


@dataclass(frozen=True)
class Evidence:
    concept_id: str
    created_at: datetime
    outcome: Outcome


@dataclass(frozen=True)
class ConceptMastery:
    concept_id: str
    p_known: float
    evidence_count: int

    @property
    def is_weak(self) -> bool:
        return self.p_known < WEAK_BELOW


def update(p_known: float, outcome: Outcome, params: BktParams = DEFAULT_PARAMS) -> float:
    """One BKT step: condition on the answer, then allow for learning."""
    if outcome is Outcome.CORRECT:
        right = p_known * (1 - params.p_slip)
        posterior = right / (right + (1 - p_known) * params.p_guess)
    elif outcome is Outcome.WRONG:
        slip = p_known * params.p_slip
        posterior = slip / (slip + (1 - p_known) * (1 - params.p_guess))
    else:
        posterior = p_known
    return posterior + (1 - posterior) * params.p_learn


def trace(outcomes: list[Outcome], params: BktParams = DEFAULT_PARAMS) -> float:
    p_known = params.p_init
    for outcome in outcomes:
        p_known = update(p_known, outcome, params)
    return p_known


def _verified_evidence(db: Session, student_id: str) -> list[Evidence]:
    rows = db.execute(
        select(
            VerifiedQuestion.topic_id,
            StudentAttempt.created_at,
            StudentAttempt.correct,
            StudentAttempt.independent_success,
        )
        .join(VerifiedQuestion, VerifiedQuestion.question_code == StudentAttempt.question_code)
        .where(StudentAttempt.student_id == student_id)
    ).all()
    evidence = []
    for concept_id, created_at, correct, independent in rows:
        if not correct:
            outcome = Outcome.WRONG
        else:
            outcome = Outcome.CORRECT if independent else Outcome.ASSISTED
        evidence.append(Evidence(concept_id, created_at, outcome))
    return evidence


def _flagged_evidence(db: Session, student_id: str) -> list[Evidence]:
    flagged = (
        db.execute(
            select(FlaggedQuestion).where(
                FlaggedQuestion.student_id == student_id, FlaggedQuestion.concept_id.is_not(None)
            )
        )
        .scalars()
        .all()
    )
    concept_by_id = {f.id: f.concept_id for f in flagged}
    # The wrong answer on the paper is the first piece of evidence.
    evidence = [Evidence(f.concept_id, f.created_at, Outcome.WRONG) for f in flagged]
    if not concept_by_id:
        return evidence

    hint_times: dict[int, list[datetime]] = {}
    for question_id, created_at in db.execute(
        select(FlaggedHintEvent.flagged_question_id, FlaggedHintEvent.created_at).where(
            FlaggedHintEvent.flagged_question_id.in_(concept_by_id)
        )
    ):
        hint_times.setdefault(question_id, []).append(created_at)

    attempts = db.execute(
        select(FlaggedAttempt.flagged_question_id, FlaggedAttempt.created_at, FlaggedAttempt.correct).where(
            FlaggedAttempt.flagged_question_id.in_(concept_by_id), FlaggedAttempt.correct.is_not(None)
        )
    )
    for question_id, created_at, correct in attempts:
        hinted = any(t < created_at for t in hint_times.get(question_id, []))
        if not correct:
            outcome = Outcome.WRONG
        else:
            outcome = Outcome.ASSISTED if hinted else Outcome.CORRECT
        evidence.append(Evidence(concept_by_id[question_id], created_at, outcome))
    return evidence


def estimate_mastery(
    db: Session, student_id: str, params: BktParams = DEFAULT_PARAMS
) -> dict[str, ConceptMastery]:
    """Mastery of every concept the student has practised. Concepts with no evidence are
    left out: unknown is not the same as weak.
    """
    by_concept: dict[str, list[Evidence]] = {}
    for item in _verified_evidence(db, student_id) + _flagged_evidence(db, student_id):
        by_concept.setdefault(item.concept_id, []).append(item)

    mastery = {}
    for concept_id, items in by_concept.items():
        items.sort(key=lambda e: e.created_at)
        p_known = trace([e.outcome for e in items], params)
        mastery[concept_id] = ConceptMastery(concept_id, p_known, len(items))
    return mastery
