"""Check that a sentence the AI quotes is really on a book page.

A page's text comes from a PDF, so its spaces, line breaks and raised numbers differ from
the AI's copy: 6.02 × 10^23 mol^-1 is "6.02 × 1023 mol-1" there. Only what must agree is
compared: the letters, the numbers and the signs.
"""

import re
import unicodedata
from collections.abc import Sequence

from app.services.rag.retrieval import RetrievedChunk

# A shorter piece can be on a page by chance.
MIN_PIECE_CHARS = 20

# The books print a minus as any of these. The last two are the bar over OH and Cl.
_MINUS_SIGNS = "\u2010\u2011\u2012\u2013\u2014\u2212\u02c9\u0305"
_SAME_SIGN = str.maketrans({**dict.fromkeys(_MINUS_SIGNS, "-"), "×": "x"})
# Arrows are often lost in the PDF text, so they are not compared.
_ARROWS_RE = re.compile(r"<=>|<->|->")
_NOT_COMPARED_RE = re.compile(r"[^a-z0-9.<>=≤≥+%-]")
# A dash or a point counts only beside a number: "mol-1" and "0.25", not "Born-Haber".
_OUTSIDE_NUMBERS_RE = re.compile(r"(?<!\d)-(?!\d)|(?<!\d)\.|\.(?!\d)")
_LEFT_OUT_RE = re.compile(r"\.{3,}|…")


def _compared(text: str) -> str:
    text = unicodedata.normalize("NFKD", text).casefold().translate(_SAME_SIGN)
    text = _NOT_COMPARED_RE.sub("", _ARROWS_RE.sub("", text))
    return _OUTSIDE_NUMBERS_RE.sub("", text)


def _has_in_order(page: str, pieces: Sequence[str]) -> bool:
    at = 0
    for piece in pieces:
        at = page.find(piece, at)
        if at < 0:
            return False
        at += len(piece)
    return True


def _pieces(quote: str) -> list[str]:
    return [piece for piece in map(_compared, _LEFT_OUT_RE.split(quote)) if piece]


def has_words(text: str, quote: str) -> bool:
    """True when the quoted words are in the text, however short they are."""
    pieces = _pieces(quote)
    return bool(pieces) and _has_in_order(_compared(text), pieces)


def find_quote(quote: str, passages: Sequence[RetrievedChunk]) -> RetrievedChunk | None:
    """The passage that has the quoted words, or None. "..." may stand for words left out."""
    pieces = _pieces(quote)
    if not pieces or min(map(len, pieces)) < MIN_PIECE_CHARS:
        return None
    return next((p for p in passages if _has_in_order(_compared(p.content), pieces)), None)
