from pathlib import Path

from pydantic import model_validator
from pydantic_settings import (
    BaseSettings,
    DotEnvSettingsSource,
    EnvSettingsSource,
    PydanticBaseSettingsSource,
    SettingsConfigDict,
)

# The whole project keeps one .env, in its root folder. A name there that two services
# use differently carries the service's name in front, e.g. TUTOR_INTEGRATION_KEY_COMPONENT2.
# The name with this prefix wins over the plain one.
OWN_PREFIX = "TUTOR_"


def project_env_file() -> Path | None:
    """The project's .env, when this service is started from inside the project.

    The project root is the folder that holds services/. Started anywhere else (a
    container, an empty test folder) no file is read: only the environment counts.
    """
    here = Path(__file__).resolve()
    root = next((folder.parent for folder in here.parents if folder.name == "services"), None)
    if root is None or not Path.cwd().resolve().is_relative_to(root):
        return None
    return root / ".env"


def with_own_prefix(
    settings_cls: type[BaseSettings],
    init_settings: PydanticBaseSettingsSource,
    env_settings: PydanticBaseSettingsSource,
    dotenv_settings: PydanticBaseSettingsSource,
    file_secret_settings: PydanticBaseSettingsSource,
) -> tuple[PydanticBaseSettingsSource, ...]:
    """The usual sources, each one read first by its prefixed name, then by its plain name.

    The environment still beats the .env file, whichever name is used.
    """
    sources = [init_settings, EnvSettingsSource(settings_cls, env_prefix=OWN_PREFIX), env_settings]
    if isinstance(dotenv_settings, DotEnvSettingsSource):
        sources.append(
            DotEnvSettingsSource(
                settings_cls,
                env_file=dotenv_settings.env_file,
                env_file_encoding=dotenv_settings.env_file_encoding,
                env_prefix=OWN_PREFIX,
            )
        )
    return (*sources, dotenv_settings, file_secret_settings)


class Settings(BaseSettings):
    app_name: str = "Chemistry Tutor API"
    environment: str = "development"

    # Supabase
    supabase_url: str = ""
    supabase_key: str = ""
    db_schema: str = "support"
    database_url: str = ""

    # LLM provider (filled in later step)
    llm_provider: str = "groq"
    groq_api_key: str = ""

    # Sinhala speech-to-text only (app/services/speech/transcription.py) —
    # English STT stays on Groq Whisper.
    gemini_api_key: str = ""

    # The Groq model that reads a question from a photo (app/services/tutoring/question_photo.py).
    photo_model: str = "qwen/qwen3.8-27b"

    # Tesseract's language folder, for OCR of scanned book pages (scripts/ingest_documents.py --ocr).
    tessdata_prefix: str = ""

    # Mastery-conditioned retrieval (app/services/rag/mastery_retrieval.py): add recap passages
    # for prerequisites the student is weak in. False gives the plain baseline, for comparisons.
    mastery_retrieval: bool = True

    # Look for a misconception behind a wrong answer, and show it to the student. Off: on the
    # 2024 paper the finder was right 7 times in 17 (knowledge/evaluations).
    misconceptions_for_students: bool = False

    # Where the assessment service (component 2) is. The student's wrong answers are read from it.
    assessment_service_url: str = "http://127.0.0.1:8001"

    # POST /tutor/ask-raw is an UNGROUNDED model call kept only to compare against
    # the grounded /tutor/ask during development. Off unless explicitly enabled,
    # and never allowed in production (checked below, so the service refuses to start).
    enable_raw_tutor: bool = False

    # Service-to-service credentials for machine ingestion (POST
    # /practice/flagged-questions), one per calling component, sent as
    # X-Integration-Key - the same scheme as assessment-service's /integration API.
    # Empty = that component cannot call in. Never an end-user token.
    integration_key_component2: str = ""  # assessment (reports wrong answers)

    model_config = SettingsConfigDict(env_file=project_env_file(), extra="ignore")

    @classmethod
    def settings_customise_sources(
        cls,
        settings_cls: type[BaseSettings],
        init_settings: PydanticBaseSettingsSource,
        env_settings: PydanticBaseSettingsSource,
        dotenv_settings: PydanticBaseSettingsSource,
        file_secret_settings: PydanticBaseSettingsSource,
    ) -> tuple[PydanticBaseSettingsSource, ...]:
        return with_own_prefix(
            settings_cls, init_settings, env_settings, dotenv_settings, file_secret_settings
        )

    @model_validator(mode="after")
    def _raw_tutor_never_in_production(self) -> "Settings":
        if self.enable_raw_tutor and self.environment.strip().lower() == "production":
            raise ValueError("ENABLE_RAW_TUTOR must not be true when ENVIRONMENT=production")
        if self.integration_key_component2 and len(self.integration_key_component2) < 16:
            raise ValueError("INTEGRATION_KEY_COMPONENT2 must be at least 16 characters")
        return self


settings = Settings()
