"""The chat (/tutor/ask): what the student gets for each kind of question.

The search and the AI are fakes: nothing here uses the database, the network or a model.
"""

from collections.abc import Callable
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

import app.api.tutor as tutor_module
import app.services.tutoring.grounded_answer as grounded_module
from app.main import app
from app.services.rag.retrieval import RetrievedChunk
from app.services.tutoring.chat_reply import AnswerStatus
from app.services.tutoring.grounded_answer import MAX_PASSAGE_CHARS, MESSAGES

client = TestClient(app)

BOOK = "Grade 12 Chemistry Resource Book"
SENTENCE = "The mole is the SI unit used to measure an amount of substance."


def page(number: int, text: str = "Text about gases.", similarity: float = 0.6) -> RetrievedChunk:
    return RetrievedChunk(text, "3", "The mole concept", number, BOOK, similarity)


PAGES = [page(98), page(99, f"1.1 {SENTENCE} It has a symbol.")]


def reply(
    match: str = "exact", sources: str = "2", quote: str = SENTENCE, answer: str = "A mole is a unit."
) -> str:
    return f"MATCH: {match}\nSOURCES: {sources}\nQUOTE: {quote}\nANSWER:\n{answer}"


class FakeProvider:
    def __init__(self, text: str | Exception):
        self.text = text
        self.prompts: list[str] = []
        self.messages: list[str] = []

    def generate_response(self, system_prompt: str, user_message: str, max_tokens: int = 1500) -> str:
        self.prompts.append(system_prompt)
        self.messages.append(user_message)
        if isinstance(self.text, Exception):
            raise self.text
        return self.text


@pytest.fixture
def ask(monkeypatch: pytest.MonkeyPatch):
    """Ask one question. Gives back the response, what was searched for and what the AI was sent."""
    app.dependency_overrides[tutor_module.get_db] = lambda: iter([None])

    def _ask(
        text: str | Exception, *, search: Callable[[str], list[RetrievedChunk]] = lambda _q: PAGES, **body
    ) -> SimpleNamespace:
        provider, queries = FakeProvider(text), []

        def fake_search(_db, query, top_k=5):
            queries.append(query)
            return search(query)

        monkeypatch.setattr(grounded_module, "search_chunks", fake_search)
        monkeypatch.setattr(grounded_module, "get_llm_provider", lambda: provider)
        response = client.post("/api/v1/tutor/ask", json={"question": "What is a mole?", **body})
        return SimpleNamespace(
            response=response,
            data=response.json(),
            queries=queries,
            prompts=provider.prompts,
            messages=provider.messages,
        )

    yield _ask
    app.dependency_overrides.pop(tutor_module.get_db, None)


# An answer from the books


def test_an_exact_answer_shows_the_books_own_sentence_and_its_page(ask):
    data = ask(reply()).data
    cited = {"document_title": BOOK, "unit": "3", "section": "The mole concept", "page_number": 99}
    assert (data["status"], data["grounded"]) == ("exact", True)
    assert data["answer"] == "A mole is a unit."
    assert data["citations"] == [cited]  # only the page it used, not every page that was found
    assert data["book_quote"] == {"text": SENTENCE, "page": cited}


def test_a_sentence_that_is_not_on_the_page_is_not_shown_as_a_quote(ask):
    data = ask(reply(quote="The mole is the SI unit used to measure an amount of energy.")).data
    assert (data["status"], data["answer"]) == ("exact", "A mole is a unit.")
    assert data["book_quote"] is None


def test_a_quote_must_come_from_a_page_the_answer_names(ask):
    assert ask(reply(sources="1")).data["book_quote"] is None


def test_the_closest_material_comes_without_a_quote(ask):
    data = ask(reply("closest", "1, 2")).data
    assert (data["status"], data["grounded"], data["book_quote"]) == ("closest", True, None)
    assert [citation["page_number"] for citation in data["citations"]] == [98, 99]


@pytest.mark.parametrize("sources", ["none", "7"])
def test_an_answer_that_names_no_page_is_not_shown(ask, sources: str):
    data = ask(reply(sources=sources, answer="From my own knowledge.")).data
    assert (data["status"], data["grounded"], data["citations"]) == ("not_in_books", False, [])
    assert "From my own knowledge" not in data["answer"]


# No answer from the books


@pytest.mark.parametrize("language", ["en", "si"])
@pytest.mark.parametrize("status", ["not_in_books", "not_chemistry", "personal"])
def test_every_other_kind_of_question_gets_a_fixed_message(ask, status: str, language: str):
    data = ask(f"MATCH: {status}\nANSWER:\nParis.", language=language).data
    assert data["answer"] == MESSAGES[AnswerStatus(status)][language]
    assert (data["status"], data["grounded"], data["citations"]) == (status, False, [])


def test_the_fixed_messages_say_where_to_go():
    for language in ("en", "si"):
        assert "Worked steps" in MESSAGES[AnswerStatus.NOT_IN_BOOKS][language]
        personal = MESSAGES[AnswerStatus.PERSONAL][language]
        assert all(part in personal for part in ("Consultation", "1926", "1333"))


@pytest.mark.parametrize(
    "text",
    [
        RuntimeError("connection refused: api.groq.com unreachable (fake, for testing)"),
        "The mole is a unit, but this reply does not say how well the books match.",
    ],
)
def test_a_failed_or_unreadable_reply_is_never_shown(ask, text: str | Exception):
    asked = ask(text)
    assert asked.response.status_code == 200
    assert (asked.data["status"], asked.data["grounded"]) == ("unavailable", False)
    assert asked.data["answer"] == MESSAGES[AnswerStatus.UNAVAILABLE]["en"]


# What the AI is given


def test_pages_below_the_floor_are_left_out_when_a_better_one_was_found(ask):
    found = [page(1, "Good page."), page(2, "Weak page.", similarity=0.35)]
    prompt = ask(reply(sources="1"), search=lambda _q: found).prompts[0]
    assert "Good page." in prompt and "Weak page." not in prompt


def test_with_only_weak_pages_the_ai_still_decides_what_kind_of_question_it_is(ask):
    # A real unrelated question ("capital of France") scored 0.32-0.35 against the books.
    weak = [page(number, f"Weak page {number}.", similarity=0.35) for number in range(1, 6)]
    asked = ask("MATCH: not_chemistry", search=lambda _q: weak, question="What is the capital of France?")
    assert asked.data["status"] == "not_chemistry"
    assert [number for number in range(1, 6) if f"Weak page {number}." in asked.prompts[0]] == [1, 2, 3]


def test_a_question_that_finds_no_page_at_all(ask):
    asked = ask("MATCH: not_in_books", search=lambda _q: [])
    assert "Context passages:\n(none found)" in asked.prompts[0]
    assert asked.data["status"] == "not_in_books"


def test_a_long_page_is_cut(ask):
    long_page = page(1, "a" * MAX_PASSAGE_CHARS + "THE REST")
    prompt = ask(reply(sources="1"), search=lambda _q: [long_page]).prompts[0]
    assert "a" * MAX_PASSAGE_CHARS in prompt and "THE REST" not in prompt


@pytest.mark.parametrize(
    ("options", "rule", "spoken"),
    [
        ({}, "Write the answer in English.", False),
        ({"concise": True}, "Write the answer in English.", True),
        ({"language": "si"}, "with the English term in brackets", False),
        ({"language": "si", "concise": True}, "every word in Sinhala letters", True),
    ],
)
def test_the_answer_suits_its_language_and_how_it_is_read(ask, options: dict, rule: str, spoken: bool):
    prompt = ask(reply(), **options).prompts[0]
    assert rule in prompt
    assert ("read aloud" in prompt) is spoken
    assert ("**bold** for key terms" in prompt) is not spoken


# Follow-up questions


HISTORY = [{"question": "What is Hund's rule?", "answer": "Electrons fill orbitals one by one."}]


def test_a_follow_up_is_read_with_the_earlier_chat(ask):
    asked = ask(reply(), question="Give an example", history=HISTORY)
    assert asked.queries == ["Give an example", "What is Hund's rule? Electrons fill orbitals one by one."]
    assert asked.messages == [
        "Earlier in this chat:\nStudent: What is Hund's rule?\nTutor: Electrons fill orbitals one by one."
        "\n\nThe student's question now:\nGive an example"
    ]
    assert "Hund" not in asked.prompts[0]  # the chat is the student's text, never an instruction


@pytest.mark.parametrize("language", ["en", "si"])
def test_a_follow_up_after_a_refusal_is_about_the_last_answered_topic(ask, language: str):
    refused = {
        "question": "Another one",
        "answer": ask("MATCH: not_in_books", language=language).data["answer"],
    }
    asked = ask(reply(), question="Give an example", history=[*HISTORY, refused])
    assert asked.queries[1] == "What is Hund's rule? Electrons fill orbitals one by one."
    only_refused = ask(reply(), question="Why?", history=[refused])
    assert only_refused.queries[1].startswith("Another one")


def test_a_first_question_is_searched_and_sent_alone(ask):
    asked = ask(reply())
    assert (asked.queries, asked.messages) == (["What is a mole?"], ["What is a mole?"])


def test_a_follow_up_gets_pages_from_both_searches_without_repeats(ask):
    def search(query: str) -> list[RetrievedChunk]:
        if "Hund" in query:
            return [page(35, "Hund page.", 0.7), page(9, "Shared page.", 0.5)]
        return [page(9, "Shared page.", 0.3), page(4, "Loose page.", 0.45)]

    asked = ask(reply(sources="1"), search=search, question="Give an example", history=HISTORY)
    # The shared page counts once, with the better of its two scores.
    order = ["[1] (Grade 12 Chemistry Resource Book, Unit 3)\nShared page.", "Hund page.", "Loose page."]
    places = [asked.prompts[0].index(text) for text in order]
    assert places == sorted(places)
    assert asked.prompts[0].count("Shared page.") == 1


def test_a_long_earlier_answer_is_cut(ask):
    history = [{"question": "Q" * 900, "answer": "A" * 6000}]
    message = ask(reply(), history=history).messages[0]
    assert "Q" * 500 in message and "Q" * 501 not in message
    assert "A" * 500 in message and "A" * 501 not in message


# Requests that are refused


@pytest.mark.parametrize(
    "body",
    [
        {"question": "  "},
        {"question": "x" * 1001},
        {"language": "fr"},
        {"history": HISTORY * 4},
    ],
)
def test_a_bad_request_never_reaches_the_search_or_the_ai(ask, body: dict):
    asked = ask(reply(), **body)
    assert asked.response.status_code == 422
    assert (asked.queries, asked.prompts) == ([], [])
