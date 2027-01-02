import io

import pytest
from fastapi.testclient import TestClient

import app.api.voice as voice_module
import app.services.speech.transcription as transcription_module
from app.main import app

client = TestClient(app)


def test_transcribe_returns_text(monkeypatch):
    monkeypatch.setattr(
        voice_module, "transcribe_audio", lambda audio, language_hint=None: "mola kiyanne mokakda"
    )

    response = client.post(
        "/api/v1/voice/transcribe",
        files={"audio": ("test.wav", io.BytesIO(b"fake audio bytes"), "audio/wav")},
        data={"language": "si"},
    )

    assert response.status_code == 200
    assert response.json() == {"text": "mola kiyanne mokakda"}


def _failing(*_args, **_kwargs):
    raise RuntimeError("429 from a provider, key gsk_secret (fake, for testing)")


def test_a_failed_transcription_says_what_to_do_and_hides_the_reason(monkeypatch):
    monkeypatch.setattr(voice_module, "transcribe_audio", _failing)

    response = client.post("/api/v1/voice/transcribe", files={"audio": ("a.webm", b"audio", "audio/webm")})

    assert response.status_code == 503
    assert "type it" in response.json()["detail"]
    assert "gsk_secret" not in response.text


def test_a_clip_that_is_too_large_is_refused(monkeypatch):
    monkeypatch.setattr(voice_module, "MAX_AUDIO_BYTES", 4)
    monkeypatch.setattr(voice_module, "transcribe_audio", _failing)

    response = client.post("/api/v1/voice/transcribe", files={"audio": ("a.webm", b"audio", "audio/webm")})

    assert response.status_code == 413


@pytest.fixture
def transcribers(monkeypatch):
    """Fakes for both speech services. Gives back the names of the ones that were used."""
    used: list[str] = []

    def fake(name: str):
        return lambda *_args: used.append(name) or f" {name} text "

    monkeypatch.setattr(transcription_module.settings, "gemini_api_key", "test-key")
    monkeypatch.setattr(transcription_module, "_transcribe_sinhala_with_gemini", fake("gemini"))
    monkeypatch.setattr(transcription_module, "_transcribe_with_groq", fake("whisper"))
    return used


@pytest.mark.parametrize(("language", "service"), [("si", "gemini"), ("en", "whisper"), (None, "whisper")])
def test_each_language_has_its_own_transcriber(transcribers, language, service):
    assert transcription_module.transcribe_audio(io.BytesIO(b"audio"), language) == f"{service} text"
    assert transcribers == [service]


def test_sinhala_falls_back_to_whisper_when_gemini_fails(transcribers, monkeypatch):
    monkeypatch.setattr(transcription_module, "_transcribe_sinhala_with_gemini", _failing)

    assert transcription_module.transcribe_audio(io.BytesIO(b"audio"), "si") == "whisper text"


def test_synthesize_returns_wav_audio(monkeypatch):
    monkeypatch.setattr(voice_module, "synthesize_sinhala_speech", lambda text: b"fake wav bytes")

    response = client.post("/api/v1/voice/synthesize", json={"text": "මොලයක් කියන්නේ මෝකක්ද?"})

    assert response.status_code == 200
    assert response.content == b"fake wav bytes"
    assert response.headers["content-type"] == "audio/wav"
