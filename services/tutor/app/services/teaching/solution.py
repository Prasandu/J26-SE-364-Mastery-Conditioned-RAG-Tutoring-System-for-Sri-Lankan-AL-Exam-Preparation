"""Worked steps: the shape of a solved question, and the checks on it.

The AI writes the solution. Before a student sees it, the server works out every
calculation again and checks that every chemical equation balances. That covers the
arithmetic, not the Chemistry: a wrong method with right sums still passes, which is why
the page always says that an AI wrote the solution.
"""

import math
import re
from dataclasses import dataclass, field
from decimal import Decimal
from enum import StrEnum
from itertools import islice, product
from typing import Annotated, Any, Literal

from pydantic import BaseModel, BeforeValidator, Field, ValidationError

from app.schemas.tutor import Citation
from app.services.teaching.actions import (
    RESULT,
    ChemEquationBlock,
    TeachingRejected,
    evaluate,
    matches_display,
)
from app.services.teaching.chemistry import FormulaError, check_balanced, parse_formula

# A student rounds on the way, so a last digit that differs a little is not a mistake.
ROUNDING_TOLERANCE = 0.01
# A number with more digits than this before or after the point is not a real answer.
MAX_MAGNITUDE = 300
# A longer sum or equation is shown, but not checked.
MAX_CHECKED_CHARS = 300


class SolutionStatus(StrEnum):
    SOLVED = "solved"
    NOT_CHEMISTRY = "not_chemistry"
    UNCLEAR = "unclear"  # something the question needs is missing, such as a figure
    NOT_SOLVED = "not_solved"  # the working still had a mistake after one more try
    UNAVAILABLE = "unavailable"  # the AI service failed


# What the AI sent. Text it left out is allowed, and fields we did not ask for are ignored.


def _as_text(value: Any) -> str:
    text = str(value).strip() if isinstance(value, str | int | float) else ""
    return "" if text.lower() in {"null", "none"} else text


def _as_list(value: Any) -> list:
    if value is None or value == "":
        return []
    return value if isinstance(value, list) else [value]


Text = Annotated[str, BeforeValidator(_as_text)]


class ProposedCalculation(BaseModel):
    formula: Text = ""
    result: Text = ""


class ProposedStep(BaseModel):
    title: Text = ""
    explanation: Text = ""
    why: Text = ""
    calculation: Annotated[
        ProposedCalculation | None, BeforeValidator(lambda v: v if isinstance(v, dict) else None)
    ] = None
    equation: Text = ""


class ProposedSolution(BaseModel):
    status: Literal["solved", "not_chemistry", "unclear"] = "solved"
    message: Text = ""
    idea: Text = ""
    given: Annotated[list[Text], BeforeValidator(_as_list)] = Field(default_factory=list)
    steps: Annotated[list[ProposedStep], BeforeValidator(_as_list)] = Field(default_factory=list)
    answer: Text = ""
    option: Any = None
    common_mistake: Text = ""
    sources: Annotated[list[Any], BeforeValidator(_as_list)] = Field(default_factory=list)


# What the student gets.


class Calculation(BaseModel):
    formula: str
    result: str
    # True when the server worked it out again and got the same number.
    checked: bool


class SolutionStep(BaseModel):
    title: str
    explanation: str
    why: str
    calculation: Calculation | None = None
    # Balanced, checked by the server. One it cannot read is sent as plain text instead.
    equation: ChemEquationBlock | None = None
    equation_text: str = ""


class Solution(BaseModel):
    status: SolutionStatus
    # Shown instead of the steps when the status is not "solved".
    message: str = ""
    idea: str = ""
    given: list[str] = Field(default_factory=list)
    steps: list[SolutionStep] = Field(default_factory=list)
    answer: str = ""
    # The option number, for a multiple choice question.
    option: int | None = None
    common_mistake: str = ""
    citations: list[Citation] = Field(default_factory=list)
    # False: the AI used its own knowledge, and the page says so.
    from_books: bool = False
    ai_generated: Literal[True] = True


# Reading numbers and formulas the way people write them

_DASHES_AND_SPACES = str.maketrans(
    {**dict.fromkeys("\u2010\u2011\u2012\u2013\u2212", "-"), **dict.fromkeys("\u00a0\u2009\u202f", " ")}
)
_SUBSCRIPTS = str.maketrans("₀₁₂₃₄₅₆₇₈₉", "0123456789")
_SUPERSCRIPTS = str.maketrans("⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻", "0123456789+-")
_SUPERSCRIPT_RUN_RE = re.compile("[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+")
_OPERATORS = str.maketrans({"×": "*", "·": "*", "÷": "/", "^": "**", "≈": "="})
# "1.8 x 10^-5" and "1.8 × 10^(-5)" are one number, and so is "10^-14" alone.
_POWER_OF_TEN_RE = re.compile(
    r"(?:(\d+(?:\.\d+)?)\s*[xX×]\s*|(?<![\w.]))10\s*\^\s*"
    r"(?:\(\s*([+-]?\d+)\s*\)|([+-]?\d+)(?![\d.]))"
)
_TIMES_RE = re.compile(r"(?<=[\d)])\s*[xX]\s*(?=[\d(])")  # 2 x 23
_NUMBER_THEN_BRACKET_RE = re.compile(r"(?<![\w.])(\d+(?:\.\d+)?)\s*\(")  # 2(23), but not log10(23)
_BRACKET_THEN_BRACKET_RE = re.compile(r"\)\s*\(")  # (0.1)(0.25)
_TIMES_HUNDRED_PERCENT_RE = re.compile(r"\b100\s*%")
_THOUSANDS_RE = re.compile(r"(?<=\d)[, ](?=\d{3}(?!\d))")
_BARE_NUMBER_RE = re.compile(r"[+-]?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?")


def plain_text(text: str) -> str:
    """The same text with plain signs: H₂SO₄ as H2SO4 and 10⁻⁵ as 10^-5."""
    text = text.translate(_DASHES_AND_SPACES).translate(_SUBSCRIPTS)
    return _SUPERSCRIPT_RUN_RE.sub(lambda run: "^" + run.group().translate(_SUPERSCRIPTS), text)


def plain_math(text: str) -> str:
    """A sum the server can work out: 1.8 × 10⁻⁵ ÷ 0.1 becomes 1.8e-5 / 0.1."""
    text = _POWER_OF_TEN_RE.sub(lambda m: f"{m[1] or 1}e{m[2] or m[3]}", plain_text(text))
    text = _TIMES_RE.sub("*", text).translate(_OPERATORS)
    text = _NUMBER_THEN_BRACKET_RE.sub(r"\1*(", text)
    text = _BRACKET_THEN_BRACKET_RE.sub(")*(", text)
    return _THOUSANDS_RE.sub("", _TIMES_HUNDRED_PERCENT_RE.sub("100", text))


def _stated_number(result: str) -> Decimal | None:
    """The number in a result such as "0.250 mol" or "pH = 2.87", if it has one."""
    match = RESULT.match(plain_math(result).split("=")[-1].lstrip("~ "))
    number = Decimal(match.group(1)) if match else None
    return None if number is None or abs(number.adjusted()) > MAX_MAGNITUDE else number


def _name_and_sum(formula: str) -> tuple[str, str]:
    """The name and the last part with a sum: c = n / V = 0.25 / 0.5 gives c and 0.25 / 0.5."""
    first, *rest = (part.strip() for part in plain_math(formula).split("="))
    if not rest:
        return "", first
    sums = [part for part in rest if part and not _BARE_NUMBER_RE.fullmatch(part)]
    return first, sums[-1] if sums else rest[-1]


def _same_number(stated: Decimal, values: list[float], result: str) -> bool:
    worked_out = values + [value * 100 for value in values] if "%" in result else values
    return any(
        matches_display(stated, v) or math.isclose(float(stated), v, rel_tol=ROUNDING_TOLERANCE)
        for v in worked_out
    )


# The checks


@dataclass
class CheckedSteps:
    steps: list[SolutionStep] = field(default_factory=list)
    # One line for each mistake the server found, worded for the AI to correct.
    mistakes: list[str] = field(default_factory=list)


@dataclass
class _EarlierSteps:
    """The names earlier steps gave a number to. A later step may go on with the exact
    number or with the rounded one it showed, and both are right.
    """

    exact: dict[str, float] = field(default_factory=dict)
    shown: dict[str, float] = field(default_factory=dict)


def _check_calculation(
    proposed: ProposedCalculation | None, earlier: _EarlierSteps
) -> tuple[Calculation | None, str | None]:
    """The calculation, ticked when the server gets the same number, and the mistake when it
    gets another one. Working the server cannot follow is shown without a tick.
    """
    if proposed is None or not proposed.formula:
        return None, None
    shown = Calculation(formula=proposed.formula, result=proposed.result, checked=False)
    if len(proposed.formula) + len(proposed.result) > MAX_CHECKED_CHARS:
        return shown, None
    name, expression = _name_and_sum(proposed.formula)
    try:
        values = [evaluate(expression, known) for known in (earlier.exact, earlier.shown)]
    except TeachingRejected:
        return shown, None
    stated = _stated_number(proposed.result)
    earlier.exact[name] = values[0]
    earlier.shown[name] = values[0] if stated is None else float(stated)
    if stated is None:
        return shown, None
    if _BARE_NUMBER_RE.fullmatch(expression):
        # A given value: "M = 106" with "106 g mol-1" is shown as M = 106 g mol-1.
        return shown.model_copy(update={"formula": name or proposed.formula}), None
    if _same_number(stated, values, proposed.result):
        return shown.model_copy(update={"checked": True}), None
    return shown, f"{proposed.formula} gives {values[0]:.4g}, not {proposed.result}"


_ARROW_RE = re.compile(r"\s*(<=>|<->|⇌|↔|->|→)\s*")
_ONE_WAY = {"->", "→"}
_TERM_RE = re.compile(r"(\d{1,2})?\s*(\S.*)")
# "Fe3+" and "SO42-", written without the caret.
_BARE_CHARGE_RE = re.compile(r"(?<!\^)(\d[+-])(\((?:s|l|g|aq)\))?$")
MAX_READINGS = 64


def _readings(formula: str) -> list[str]:
    """The ways to read a formula, as written first. In "Fe3+" the 3 belongs to the charge,
    in "NH4+" it does not: whichever reading balances the equation is the one that was meant.
    """
    split = _BARE_CHARGE_RE.sub(r"^\1\2", formula)
    return [formula] if split == formula else [formula, split]


def _read_terms(side: str) -> list[tuple[int, list[str]]]:
    """The coefficient of each term, with the ways to read its formula."""
    terms = []
    for text in re.split(r"\s+\+\s+", side.strip()):
        match = _TERM_RE.fullmatch(text.strip(" ↑↓"))
        if match is None:
            raise FormulaError("an empty term")
        parse_formula(match[2])
        terms.append((int(match[1] or 1), _readings(match[2])))
    return terms


def read_equation(text: str) -> ChemEquationBlock | None:
    """An equation such as 2 H2 + O2 -> 2 H2O in its parts, or None when it cannot be read."""
    pieces = _ARROW_RE.split(plain_text(text)) if len(text) <= MAX_CHECKED_CHARS else []
    if len(pieces) != 3:
        return None
    left, arrow, right = pieces
    try:
        reactants, products = _read_terms(left), _read_terms(right)
        equations = []
        for formulas in islice(product(*(ways for _, ways in reactants + products)), MAX_READINGS):
            sides = [
                {"coefficient": coefficient, "formula": formula}
                for (coefficient, _), formula in zip(reactants + products, formulas, strict=True)
            ]
            equations.append(
                ChemEquationBlock(
                    type="chem_equation",
                    reactants=sides[: len(reactants)],
                    products=sides[len(reactants) :],
                    arrow="->" if arrow in _ONE_WAY else "<=>",
                )
            )
    except (FormulaError, ValidationError):
        return None
    return next((e for e in equations if _balance_mistake(e) is None), equations[0])


def _balance_mistake(equation: ChemEquationBlock | None) -> str | None:
    if equation is None:
        return None
    try:
        check_balanced(
            [(t.coefficient, t.formula) for t in equation.reactants],
            [(t.coefficient, t.formula) for t in equation.products],
        )
    except FormulaError as exc:
        return str(exc)
    return None


def check_steps(proposed: list[ProposedStep]) -> CheckedSteps:
    """Every step with what the server could check, and every mistake it found."""
    checked = CheckedSteps()
    earlier = _EarlierSteps()
    for number, step in enumerate(proposed, start=1):
        calculation, wrong_number = _check_calculation(step.calculation, earlier)
        equation = read_equation(step.equation)
        unbalanced = _balance_mistake(equation)
        if wrong_number:
            checked.mistakes.append(f"step {number}: {wrong_number}")
        if unbalanced:
            # An organic scheme shows only the main product, so it can never balance.
            checked.mistakes.append(
                f"step {number}: {step.equation} is not balanced, {unbalanced}. Balance it, or "
                'set "equation" to null and write the reaction in the explanation'
            )
        checked.steps.append(
            SolutionStep(
                title=step.title,
                explanation=step.explanation,
                why=step.why,
                calculation=calculation,
                equation=equation,
                equation_text="" if equation else step.equation,
            )
        )
    return checked
