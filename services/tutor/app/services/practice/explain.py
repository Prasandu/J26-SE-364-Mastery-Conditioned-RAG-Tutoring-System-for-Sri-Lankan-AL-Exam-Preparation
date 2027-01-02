"""The full solution of a question a student got wrong: how to get the right answer.

It is solved and checked like any question on the Worked steps page, but it must end at the
marking scheme's answer. It is saved, so that opening it again costs no AI call.
"""

from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.models.flagged_question import FlaggedQuestion
from app.services.practice.flagged_questions import PAPER_MCQ, accepted_options
from app.services.teaching.solution import Solution, SolutionStatus
from app.services.tutoring.solver import MarkedAnswer, solve_question


def saved_solution(flagged: FlaggedQuestion) -> Solution | None:
    """None when it was not solved yet. Rows from before 2027 hold plain text, which is not used."""
    try:
        return Solution.model_validate_json(flagged.explanation_text or "")
    except ValidationError:
        return None


def explain_flagged_question(db: Session, flagged: FlaggedQuestion) -> Solution:
    """The saved solution, or a new one (1 or 2 AI calls), which is saved when it worked out."""
    saved = saved_solution(flagged)
    if saved is not None:
        return saved
    options = accepted_options(flagged.correct_answer) if flagged.source == PAPER_MCQ else set()
    # The solver gives an option as a number, so a paper with options A to E cannot be compared.
    options = {option for option in options if option.isdigit()}
    solution = solve_question(
        db,
        flagged.question_text,
        marked=MarkedAnswer(flagged.correct_answer or "", flagged.submitted_answer, options),
    )
    if solution.status is SolutionStatus.SOLVED:
        flagged.explanation_text = solution.model_dump_json()
        db.commit()
    return solution
