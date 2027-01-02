import pytest
from fastapi import Request
from groq.resources.audio.transcriptions import Transcriptions
from groq.resources.chat.completions import Completions

import app.services.practice.misconceptions as misconceptions_module
from app.auth import get_current_user_id
from app.config import settings
from app.main import app
from app.rate_limit import limiter


async def _fake_current_user_id(request: Request) -> str:
    """Test-only override: echo back whatever student_id the request is
    actually about (path param or JSON body field), so app.auth.require_self
    trivially passes without needing a real Supabase JWT. Real verification
    is exercised separately in tests/test_auth.py.
    """
    if "student_id" in request.path_params:
        return request.path_params["student_id"]
    try:
        body = await request.json()
    except Exception:
        return "test-user"
    return body.get("student_id", "test-user")


@pytest.fixture(autouse=True)
def _no_real_groq_calls(monkeypatch: pytest.MonkeyPatch):
    """A test that forgets to fake the AI must not spend the project's daily quota."""

    def refuse(*_args, **_kwargs):
        raise AssertionError("this test called the real Groq API")

    monkeypatch.setattr(Completions, "create", refuse)
    monkeypatch.setattr(Transcriptions, "create", refuse)


@pytest.fixture(autouse=True)
def _no_mastery_retrieval(monkeypatch: pytest.MonkeyPatch):
    """Off by default: the recap step reads practice history from the database, which most
    tests fake away. Tests of the step itself turn it back on.
    """
    monkeypatch.setattr(settings, "mastery_retrieval", False)


class _NoAI:
    def generate_response(self, system_prompt: str, user_message: str, max_tokens: int = 1500) -> str:
        raise RuntimeError("tests never call the real AI from the misconception finder")


@pytest.fixture(autouse=True)
def _no_misconception_ai(monkeypatch: pytest.MonkeyPatch):
    """Wrong answers in any test would otherwise call the real AI; with this the finder
    finds nothing and saves nothing. Tests of the finder put in their own fake.
    """
    monkeypatch.setattr(misconceptions_module, "get_llm_provider", lambda: _NoAI())


@pytest.fixture(autouse=True)
def _fresh_rate_limits():
    """Every test starts with empty per-minute and per-day counters."""
    limiter.reset()
    yield
    limiter.reset()


@pytest.fixture(autouse=True)
def _override_auth():
    app.dependency_overrides[get_current_user_id] = _fake_current_user_id
    yield
    app.dependency_overrides.pop(get_current_user_id, None)
