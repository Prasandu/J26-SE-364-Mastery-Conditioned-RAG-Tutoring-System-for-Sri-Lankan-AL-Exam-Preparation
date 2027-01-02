"""Rules that find an AI hint which gives away the answer.

Hint levels 1-4 must leave the last step to the student. A hint is treated as a leak
when it says "the answer is ...", names the correct MCQ option or repeats its text, or
contains the correct value or word that the question itself does not already contain. The
rules are strict on purpose: a blocked good hint costs a retry, a leaked answer costs the
learning. What they cannot see, such as an answer in other words, is left to hint_check.py.
"""

import math
import re

# Close enough to count as the same value, so "0.50" or a rounded "72.7" still leaks.
_RELATIVE_TOLERANCE = 5e-3

_REVEAL_PHRASE_RE = re.compile(
    r"\b(?:final|correct|right)\s+(?:answer|option|choice)\s*(?:is|=|:|would\s+be)"
    r"|\banswer\s*(?:is\b|=|:)\s*[\w(+\-−]",
    re.IGNORECASE,
)
# A number not glued to a letter or digit in front, so "H2O" and "SO4" are skipped, and not
# the power in "cm^3" or "dm^-3".
_NUMBER_RE = re.compile(r"(?<![\w.^])(?<!\^[-+])[-+]?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?")
# The AI writes a power as 10^-4, 10^{-4} or 10⁻⁴.
_BRACED_POWER_RE = re.compile(r"\^\s*\{\s*([-+]?\d+)\s*\}")
_RAISED_RE = re.compile(r"[⁺⁻]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+")
_RAISED_TO_PLAIN = str.maketrans("⁺⁻⁰¹²³⁴⁵⁶⁷⁸⁹", "+-0123456789")
_SCIENTIFIC_RE = re.compile(r"(?<=\d)\s*(?:[x×*]|\\times)\s*10\s*\^\s*([-+]?\d+)")
_POWER_OF_TEN_RE = re.compile(r"(?<![\w.])10\s*\^\s*([-+]?\d+)")
# Numbers that label things rather than state values: citations "[2]", "Step 3", "1." list markers.
_LABEL_RE = re.compile(r"\[\d+\]|\bstep\s+\d+|^\s*\d+[.)]\s", re.IGNORECASE | re.MULTILINE)
# One option, or two that are both accepted: "4/5".
_MCQ_ANSWER_RE = re.compile(r"^\(?\s*([1-5A-E])(?:\s*/\s*([1-5A-E]))?\s*\)?$")
_MCQ_OPTIONS_RE = re.compile(r"\(\s*1\s*\).*\(\s*2\s*\)|\(\s*A\s*\).*\(\s*B\s*\)", re.DOTALL)
# Shorter option texts, such as "CO" or "planar", are also in good hints.
_MIN_OPTION_WORDS = 3


def _with_e_powers(text: str) -> str:
    """Every power of ten written one way: 4 x 10^-12 becomes 4e-12."""
    text = _BRACED_POWER_RE.sub(r"^\1", text)
    text = _RAISED_RE.sub(lambda raised: "^" + raised[0].translate(_RAISED_TO_PLAIN), text)
    return _POWER_OF_TEN_RE.sub(r"1e\1", _SCIENTIFIC_RE.sub(r"e\1", text))


def _numbers_in(text: str) -> list[float]:
    text = _LABEL_RE.sub(" ", _with_e_powers(text.replace("−", "-")))
    return [float(number) for number in _NUMBER_RE.findall(text)]


def _answer_value(answer: str) -> float | None:
    """The answer's value when the whole answer is one number, with or without a unit."""
    values = _numbers_in(answer)
    return values[0] if len(values) == 1 else None


def _contains_value(text: str, value: float) -> bool:
    return any(math.isclose(v, value, rel_tol=_RELATIVE_TOLERANCE) for v in _numbers_in(text))


def _words(text: str) -> str:
    return " " + " ".join(re.findall(r"[a-z0-9]+", text.lower())) + " "


def _names_mcq_option(hint: str, option: str) -> bool:
    # A small (a) is a statement in the question, not option A.
    pattern = rf"\(\s*{option}\s*\)|\b(?i:option|choice)\s*\(?\s*{option}\b"
    return re.search(pattern, hint) is not None


def _right_options(correct_answer: str, question_text: str) -> list[str]:
    """The labels of the right options, or none when this is not an MCQ."""
    match = _MCQ_ANSWER_RE.match(correct_answer)
    if match is None or not _MCQ_OPTIONS_RE.search(question_text):
        return []
    return [label for label in match.groups() if label]


def _split_question(question_text: str, option: str) -> tuple[str, str]:
    """The question without its options, and the text of one option."""
    labels = "1-5" if option.isdigit() else "A-E"
    stem, *listed = re.split(rf"\(\s*([{labels}])\s*\)", question_text)
    texts = dict(zip(listed[::2], listed[1::2], strict=True))
    return stem, texts.get(option, "").strip()


def _repeats_option(hint: str, option: str, question_text: str) -> bool:
    stem, text = _split_question(question_text, option)
    value = _answer_value(text)
    if value is not None:
        # A whole number below 10 is in many good hints, as in "3 bonds".
        small = value.is_integer() and abs(value) < 10
        return not small and _contains_value(hint, value) and not _contains_value(stem, value)
    words = _words(text)
    return len(words.split()) >= _MIN_OPTION_WORDS and words in _words(hint) and words not in _words(stem)


def right_answer(correct_answer: str | None, question_text: str) -> str:
    """The right answer in words: for an MCQ with the option's text, not only its number."""
    answer = (correct_answer or "").strip()
    options = _right_options(answer, question_text)
    if not options:
        return answer
    return " or ".join(f"({option}) {_split_question(question_text, option)[1]}" for option in options)


def leaks_answer(hint: str, correct_answer: str | None, question_text: str) -> bool:
    """True when the hint gives away the answer to the question."""
    if _REVEAL_PHRASE_RE.search(hint):
        return True
    answer = (correct_answer or "").strip()
    if not answer:
        return False

    options = _right_options(answer, question_text)
    if options:
        return any(
            _names_mcq_option(hint, option) or _repeats_option(hint, option, question_text)
            for option in options
        )

    value = _answer_value(answer)
    if value is not None:
        return _contains_value(hint, value) and not _contains_value(question_text, value)

    words = _words(answer)
    if len(words.strip()) < 2:
        return False
    return words in _words(hint) and words not in _words(question_text)


_SAFE_HINTS = {
    1: "Read the question again and list what is given and what you must find. "
    'Which idea from "{topic}" links them?',
    2: 'This question is about "{topic}". Find that section in your resource book and note the key rule '
    "or formula before you start.",
    3: "What is the first quantity or fact you need to work out before you can reach the answer?",
    4: 'Write your steps in order: what is given, the rule from "{topic}" you will use, then put in the '
    "values. Check the units at each step and work out the last line yourself.",
}


def safe_hint(level: int, topic: str) -> str:
    """A fixed hint for levels 1-4 that never mentions the answer."""
    return _SAFE_HINTS[level].format(topic=topic)
