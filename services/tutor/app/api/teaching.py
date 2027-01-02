"""Worked steps. Signed-in students only, and nothing is stored.

- /teaching/solve: any Chemistry question, solved by the AI and checked by the server.
- /teaching/read-photo: the text of a question from a photo, for the student to check.
- /teaching/worked-examples/...: TUT-014, a worked example with no AI. No page shows it,
  but the whole-platform check (scripts/e2e/platform_journey.py) calls it.
"""

from typing import Annotated, Literal

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile
from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from sqlalchemy.orm import Session

from app.auth import get_current_user_id
from app.db import get_db
from app.rate_limit import PAID_PHOTO_LIMIT, PAID_TUTOR_LIMIT, limiter
from app.services.teaching.actions import ValidatedTeaching
from app.services.teaching.solution import Solution
from app.services.teaching.worked_examples import solution_concentration
from app.services.tutoring.question_photo import (
    NotAPhotoError,
    PhotoReadingError,
    read_question_photo,
)
from app.services.tutoring.solver import solve_question

router = APIRouter(prefix="/teaching", tags=["teaching"])

# Room for a whole structured question, longer than a chat message.
MAX_PROBLEM_LENGTH = 2000
MAX_PHOTO_BYTES = 10 * 1024 * 1024


class SolveIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    question: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=3, max_length=MAX_PROBLEM_LENGTH)
    ]
    language: Literal["en", "si"] = "en"


class PhotoTextOut(BaseModel):
    # Empty when the photo shows no question.
    text: str


@router.post("/solve", response_model=Solution)
@limiter.limit(PAID_TUTOR_LIMIT)
def solve(
    request: Request,
    data: SolveIn,
    db: Session = Depends(get_db),
    _user_id: str = Depends(get_current_user_id),
) -> Solution:
    """Solve a Chemistry question in small steps, each with its reason (1 or 2 AI calls)."""
    return solve_question(db, data.question, data.language)


@router.post("/read-photo", response_model=PhotoTextOut)
@limiter.limit(PAID_PHOTO_LIMIT)
def read_photo(
    request: Request,
    photo: UploadFile = File(...),
    _user_id: str = Depends(get_current_user_id),
) -> PhotoTextOut:
    """The question in a photo as text (one AI call). The photo is not saved."""
    data = photo.file.read(MAX_PHOTO_BYTES + 1)
    if len(data) > MAX_PHOTO_BYTES:
        raise HTTPException(status_code=413, detail="The photo is too large (max 10 MB).")
    try:
        text = read_question_photo(data)
    except NotAPhotoError as exc:
        raise HTTPException(status_code=415, detail="Please choose a JPG, PNG or WebP photo.") from exc
    except PhotoReadingError as exc:
        raise HTTPException(
            status_code=503, detail="The photo could not be read just now. Please type the question."
        ) from exc
    return PhotoTextOut(text=text[:MAX_PROBLEM_LENGTH])


class SolutionConcentrationIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    solute: Annotated[str, Field(pattern=r"^[A-Za-z0-9()]{1,20}$")]  # display only, e.g. Na2CO3
    mass_g: Annotated[float, Field(gt=0, le=10_000, allow_inf_nan=False)]
    molar_mass_g_per_mol: Annotated[float, Field(gt=0, le=10_000, allow_inf_nan=False)]
    volume_cm3: Annotated[float, Field(gt=0, le=100_000, allow_inf_nan=False)]


@router.post("/worked-examples/solution-concentration", response_model=ValidatedTeaching)
def worked_solution_concentration(
    data: SolutionConcentrationIn,
    _user_id: str = Depends(get_current_user_id),
) -> ValidatedTeaching:
    """Mass -> amount -> concentration, every step recomputed and unit-checked."""
    return solution_concentration(
        solute=data.solute,
        mass_g=data.mass_g,
        molar_mass_g_per_mol=data.molar_mass_g_per_mol,
        volume_cm3=data.volume_cm3,
    )
