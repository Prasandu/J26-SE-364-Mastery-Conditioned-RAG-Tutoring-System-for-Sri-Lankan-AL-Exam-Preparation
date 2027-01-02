"""The AI's reply in the chat: the form it must have, and reading it."""

import re
from collections import defaultdict
from dataclasses import dataclass, field
from enum import StrEnum


class AnswerStatus(StrEnum):
    EXACT = "exact"  # a book page states the answer
    CLOSEST = "closest"  # the nearest material in the books
    NOT_IN_BOOKS = "not_in_books"
    NOT_CHEMISTRY = "not_chemistry"
    PERSONAL = "personal"  # feelings, health or a personal problem
    UNAVAILABLE = "unavailable"  # no usable reply; the AI never sends this one itself


FROM_BOOKS = (AnswerStatus.EXACT, AnswerStatus.CLOSEST)

REPLY_FORMAT = """
Reply in exactly this form, with nothing before or after it:
MATCH: one of the five words above
SOURCES: the numbers of the passages you used, like 1, 3
QUOTE: for exact, the one sentence of a passage that states the answer, copied word for word \
in English; for closest, none
ANSWER:
the answer for the student
For not_in_books, not_chemistry and personal, write only the MATCH line.
"""

_MATCH_RE = re.compile(r"\W*(exact|closest|not[ _-]in[ _-]books|not[ _-]chemistry|personal)\b", re.IGNORECASE)
# The AI may write a field name in bold, like **MATCH:** exact
_FIELD_RE = re.compile(r"[\s*#]*(match|source|quote|answer)s?[\s*]*:(.*)", re.IGNORECASE)
# Numbers that point at a passage, like [1] or 【1】, mean nothing to the student.
_PASSAGE_MARK_RE = re.compile(r"\s*(?:\[\d+(?:,\s*\d+)*\]|【[^】]*】)")


@dataclass(frozen=True)
class ChatReply:
    status: AnswerStatus
    sources: list[int] = field(default_factory=list)  # numbers of the passages it used
    quote: str = ""
    answer: str = ""


def read_match(value: object) -> AnswerStatus | None:
    found = _MATCH_RE.match(str(value))
    return AnswerStatus(re.sub("[ -]", "_", found[1].lower())) if found else None


def clean_quote(value: object) -> str:
    text = " ".join(_PASSAGE_MARK_RE.sub("", str(value or "")).split()).strip("*\"'“”‘’ ")
    return "" if text.lower().rstrip(".") == "none" else text


def _clean_answer(lines: list[str]) -> str:
    text = _PASSAGE_MARK_RE.sub("", "\n".join(lines)).strip()
    return re.sub(r"^\*\*\s+", "", text)  # what is left of a field name in bold


def read_reply(text: str) -> ChatReply | None:
    """The reply's parts, or None when it cannot be used."""
    fields: defaultdict[str, list[str]] = defaultdict(list)
    name = ""
    for line in text.strip().splitlines():
        found = None if name == "answer" else _FIELD_RE.match(line)
        if found:
            name, line = found[1].lower(), found[2]
        elif name != "answer" and not line.strip():
            name = ""  # a blank line ends a field, so the answer is read even without its name
        fields[name].append(line)

    status = read_match(" ".join(fields["match"]))
    if status is None:
        return None
    if status not in FROM_BOOKS:
        return ChatReply(status)
    answer = _clean_answer(fields["answer"] or fields[""])
    if not answer:
        return None
    return ChatReply(
        status=status,
        sources=[int(number) for number in re.findall(r"\d{1,3}", " ".join(fields["source"]))],
        quote=clean_quote(" ".join(fields["quote"])),
        answer=answer,
    )
