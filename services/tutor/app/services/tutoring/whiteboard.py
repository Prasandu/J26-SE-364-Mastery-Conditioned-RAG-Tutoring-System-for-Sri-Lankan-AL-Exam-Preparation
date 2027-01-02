"""TUT-014 Mode A/C: the grounded tutor answers as a structured TeachingResponse.

The model sees the same retrieved NIE passages and anti-injection rules as the plain
tutor, and is asked for JSON in the TeachingResponse 1.1 shape. Nothing it returns is
shown until app/services/teaching/actions.py has validated it: shape, allowed blocks,
recomputed calculations, balanced equations, citations limited to the passages actually
retrieved for this question, no markup or links. If anything fails, the caller falls back
to the plain grounded answer - an unverified whiteboard is never rendered.

The tutor only explains; it has no access to assessment records and cannot award marks.
"""

from __future__ import annotations

import json
import logging
import re
from typing import Any

from app.services.teaching.actions import ValidatedTeaching, validate_teaching_response
from app.services.tutoring.chat_reply import FROM_BOOKS, ChatReply, clean_quote, read_match
from app.services.tutoring.llm_adapter import LLMProvider, failure_kind

logger = logging.getLogger(__name__)

# More than a plain answer needs: the JSON has many names and brackets in it.
MAX_BOARD_TOKENS = 2500

WHITEBOARD_INSTRUCTION = """
Return ONLY one JSON object - no text before or after it, no code fences - in this shape:
{{"match": "exact or closest",
 "quote": "for exact, the one sentence of a passage that states the answer, copied word for word in English",
 "schema_version": "1.1", "response_id": "r1", "language": "{language}",
 "learning_mode": "quick_explanation",
 "spoken_text": "2-5 plain sentences answering the question",
 "citations": [{{"source_id": "number of a context passage you used, e.g. 1", "page": null}}],
 "blocks": [
   {{"type": "text", "text": "a short explanation paragraph"}},
   {{"type": "table", "caption": "", "headers": ["..."], "rows": [["..."]]}},
   {{"type": "chem_equation", "reactants": [{{"coefficient": 1, "formula": "Na2CO3"}}],
     "products": [{{"coefficient": 1, "formula": "CO2"}}], "arrow": "->"}}],
 "verified_steps": [{{"id": "s1", "kind": "calculation", "label": "...",
                      "formula": "n = 26.5 / 106", "result": "0.250 mol"}}],
 "visual_actions": [{{"type": "writeEquation", "step_id": "s1"}}]}}
Rules: plain text only - no HTML, markdown or links. Use only the blocks you need.
Cite every passage you used, and only the numbers of the context passages above. Write ion
charges with a caret (SO4^2-, Fe^3+). Balance every equation. A calculation step's formula is
"name = arithmetic" using numbers or earlier step names; its result is the value and unit.
For not_in_books, not_chemistry and personal, return only {{"match": "that word"}}.
"""

LEVEL_GUIDANCE = {
    "weak": "Start from the fundamentals and use small steps.",
    "developing": "Use a normal A/L level of detail.",
    "strong": "Be concise and focus on exam-level detail.",
}


def learner_level_line(level: str | None) -> str:
    """Mastery from the student's planner changes only the depth of the explanation."""
    if level not in LEVEL_GUIDANCE:
        return ""
    return f"\nThe student's recorded mastery of this topic is {level}. {LEVEL_GUIDANCE[level]}\n"


def parse_json_object(text: str) -> dict[str, Any] | None:
    cleaned = re.sub(r"^```(?:json)?|```$", "", text.strip(), flags=re.MULTILINE).strip()
    start, end = cleaned.find("{"), cleaned.rfind("}")
    if start < 0 or end <= start:
        return None
    try:
        # strict=False allows a real line break inside a text, which models often write.
        data = json.loads(cleaned[start : end + 1], strict=False)
    except json.JSONDecodeError:
        return None
    return data if isinstance(data, dict) else None


def _rejected(problem: str) -> tuple[None, ValidatedTeaching]:
    return None, ValidatedTeaching(status="rejected", response=None, problems=[problem])


def structured_answer(
    *,
    provider: LLMProvider,
    system_prompt: str,
    user_message: str,
    language: str,
    passage_count: int,
) -> tuple[ChatReply | None, ValidatedTeaching | None]:
    """The AI's reply and its checked board. A board that cannot be used has no reply, so the
    caller asks again for a plain answer. A question with no answer in the books has no board.
    """
    prompt = system_prompt + WHITEBOARD_INSTRUCTION.format(language=language)
    try:
        raw = provider.generate_response(prompt, user_message, MAX_BOARD_TOKENS)
    except Exception as exc:
        logger.warning("the AI could not make a whiteboard: %s", failure_kind(exc))
        return _rejected("generation failed")
    data = parse_json_object(raw)
    if data is None:
        return _rejected("the answer was not valid JSON")
    match, quote = read_match(data.pop("match", "")), clean_quote(data.pop("quote", ""))
    if match is None:
        return _rejected("the answer does not say how well the books match")
    if match not in FROM_BOOKS:
        return ChatReply(match), None
    if data.get("language") != language:
        return _rejected("the answer is not in the requested language")

    allowed = {str(number) for number in range(1, passage_count + 1)}
    board = validate_teaching_response(data, allowed_source_ids=allowed)
    if board.response is None:
        return None, board
    text, citations = board.response.spoken_text.strip(), board.response.citations
    if not text or not citations:
        return _rejected("the answer has no text or names no passage")
    sources = [int(citation.source_id) for citation in citations]
    return ChatReply(match, sources=sources, quote=quote, answer=text), board
