"""Reads the signed-in student's marked papers from the assessment service (component 2).

The student's own sign-in token is passed on, so that service decides what they may see and
this one needs no key of its own. Only the fields used here are read.
"""

import time
from typing import Any, Self

import httpx
from pydantic import BaseModel, Field, TypeAdapter, ValidationError

from app.config import settings

# That service asks its database about each question of a paper, so a long paper takes it
# more than ten seconds.
TIMEOUT = httpx.Timeout(120, connect=5)
MAX_ATTEMPTS = 100
KEEP_SECONDS = 3600
MAX_KEPT = 200


class MarkedPapersUnavailableError(RuntimeError):
    """The assessment service could not be reached, or did not answer as expected."""


class Point(BaseModel):
    description: str
    status: str  # awarded, not_awarded, pending or needs_review
    evidence: str | None = None


class GivenAnswer(BaseModel):
    mcq_option: str | None = None
    text: str | None = None


class AnsweredQuestion(BaseModel):
    question_id: int
    answer: GivenAnswer | None = None
    points: list[Point] = Field(default_factory=list)  # empty until the paper is marked


class Attempt(BaseModel):
    id: str
    paper_id: int
    questions: list[AnsweredQuestion]


class Option(BaseModel):
    label: str
    text: str


class Table(BaseModel):
    headers: list[str]
    rows: list[list[str]]


class PaperQuestion(BaseModel):
    id: int
    label: str
    text: str
    options: list[Option] | None = None
    table: Table | None = None
    topics: list[str] = Field(default_factory=list)
    sub_questions: list["PaperQuestion"] = Field(default_factory=list)


class Section(BaseModel):
    questions: list[PaperQuestion]


class Paper(BaseModel):
    id: int
    title: str
    sections: list[Section]


class Topic(BaseModel):
    id: int
    code: str
    name: str
    parent_id: int | None = None


# A published paper does not change, and a paper that is only a PDF is looked at on every visit.
# Only papers the student has answered are asked for, so sharing them shows nobody a new paper.
_kept: dict[int, tuple[float, Paper]] = {}


def forget_papers() -> None:
    _kept.clear()


class MarkedPapers:
    """Use it in a with block, so that the connection is closed."""

    def __init__(self, authorization: str, transport: httpx.BaseTransport | None = None):
        self._client = httpx.Client(
            base_url=settings.assessment_service_url,
            headers={"Authorization": authorization},
            timeout=TIMEOUT,
            transport=transport,
        )

    def __enter__(self) -> Self:
        return self

    def __exit__(self, *_exc: object) -> None:
        self._client.close()

    def attempts(self) -> list[Attempt]:
        """The student's latest attempts, newest first."""
        return self._get("/attempts", list[Attempt], params={"limit": MAX_ATTEMPTS})

    def paper(self, paper_id: int) -> Paper | None:
        """None when the student may not open this paper any more."""
        read_at, kept = _kept.get(paper_id, (0.0, None))
        if kept and time.monotonic() - read_at < KEEP_SECONDS:
            return kept
        paper = self._get(f"/papers/{paper_id}", Paper, none_when_missing=True)
        if paper:
            if len(_kept) >= MAX_KEPT:
                forget_papers()
            _kept[paper_id] = (time.monotonic(), paper)
        return paper

    def topics(self) -> list[Topic]:
        return self._get("/papers/practice/topics", list[Topic])

    def _get(
        self,
        path: str,
        shape: Any,
        *,
        params: dict[str, int] | None = None,
        none_when_missing: bool = False,
    ) -> Any:
        try:
            response = self._client.get(path, params=params)
            if none_when_missing and response.status_code == httpx.codes.NOT_FOUND:
                return None
            response.raise_for_status()
            return TypeAdapter(shape).validate_json(response.content)
        except (httpx.HTTPError, ValidationError) as exc:
            status = f" {exc.response.status_code}" if isinstance(exc, httpx.HTTPStatusError) else ""
            raise MarkedPapersUnavailableError(f"{path}: {type(exc).__name__}{status}") from exc
