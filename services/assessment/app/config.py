from enum import StrEnum
from functools import lru_cache
from pathlib import Path
from typing import Annotated

from pydantic import Field, field_validator
from pydantic_settings import (
    BaseSettings,
    DotEnvSettingsSource,
    EnvSettingsSource,
    NoDecode,
    PydanticBaseSettingsSource,
    SettingsConfigDict,
)

# The whole project keeps one .env, in its root folder. A name there that two services
# use differently carries the service's name in front, e.g. ASSESSMENT_INTEGRATION_KEY_COMPONENT1.
# The name with this prefix wins over the plain one.
OWN_PREFIX = "ASSESSMENT_"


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


class ProviderName(StrEnum):
    """Which AI service to call. The base URLs live in app/ai/judge.py."""

    GEMINI = "gemini"
    # Vision only. Uses the AWS credentials in ~/.aws, so it has no API key.
    BEDROCK = "bedrock"
    GROQ = "groq"
    OPENROUTER = "openrouter"
    CEREBRAS = "cerebras"
    GITHUB = "github"
    OLLAMA = "ollama"
    HUGGINGFACE = "huggingface"  # Hugging Face's own Inference Providers router
    CUSTOM = "custom"  # any other OpenAI-compatible service; set AI_BASE_URL yourself


class Settings(BaseSettings):
    """App settings. Values come from environment variables or the project's .env file."""

    # env_ignore_empty: "DATABASE_URL=" (empty) falls back to the default below.
    model_config = SettingsConfigDict(env_file=project_env_file(), extra="ignore", env_ignore_empty=True)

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

    app_name: str = "Assessment Service"
    app_env: str = "development"
    database_url: str = "sqlite:///./assessment.db"

    # Signs login tokens (see app/services/auth.py). Empty = /auth is switched off,
    # and with it every /admin and /review route, which now need a real signed-in
    # account of the right role - there is no shared-key fallback any more. A real
    # deployment sets a long random value and never changes it without expecting
    # every signed-in user to be logged out - changing it invalidates every token
    # already issued.
    jwt_secret: str | None = Field(default=None, min_length=32)
    jwt_expires_minutes: int = Field(default=60 * 24, ge=1)  # a day, so a student is not logged out mid-paper

    # One sign-in for all four components of J26-SE-364: the integrated web app signs
    # people in with Supabase Auth, and this service accepts those access tokens too
    # (see app/services/supabase_auth.py). Empty = only this service's own tokens.
    # SUPABASE_JWKS_URL defaults to <SUPABASE_URL>/auth/v1/.well-known/jwks.json.
    supabase_url: str | None = None
    supabase_jwks_url: str | None = None

    # The /integration routes: read-only endpoints the other three components of
    # this group project (J26-SE-364) call to get a student's marks, topic
    # performance and error categories from this one. Not a human login - each
    # teammate's own service holds one of these keys, so a key can be revoked for
    # one component without affecting the others. Empty = that component's calls
    # are rejected (see app/security.py's require_integration_caller).
    integration_key_component1: str | None = Field(default=None, min_length=16)  # Virtual Chem. Laboratory
    integration_key_component3: str | None = Field(default=None, min_length=16)  # Analytics & Exam Planning
    integration_key_component4: str | None = Field(default=None, min_length=16)  # AI Cognitive Support

    # AI judge for written answers. Without a key, written answers stay "pending".
    ai_provider: ProviderName = ProviderName.GEMINI
    # AI decisions below this confidence go to teacher review instead of counting.
    ai_min_confidence: float = Field(default=0.7, ge=0, le=1)
    # Judging a hand-drawn structure/diagram/graph from its photo needs more certainty
    # than judging typed text before it counts - misjudging a drawing is costlier.
    ai_min_confidence_drawing: float = Field(default=0.9, ge=0, le=1)
    # Also ask the AI about points the checker decided. Disagreement -> teacher.
    ai_cross_check: bool = True

    # Google Gemini (ai_provider=gemini)
    gemini_api_key: str | None = None
    gemini_model: str = "gemini-3.8-flash"  # a fixed version, so research results are repeatable

    # Which AWS identity to use when a vision slot is bedrock. The model id comes
    # from that slot (e.g. VISION_FALLBACK_2_MODEL); there is no default.
    bedrock_profile: str | None = None  # empty = the default AWS profile
    bedrock_region: str | None = None  # empty = AWS_REGION, else the profile's region

    # Every other provider (Groq, OpenRouter, Cerebras, GitHub Models, Ollama, custom)
    ai_api_key: str | None = None
    ai_model: str | None = None  # empty = the provider's default model
    ai_base_url: str | None = None  # only needed when ai_provider=custom

    # Reading handwriting. Needs a model that can see images.
    vision_provider: ProviderName = ProviderName.GEMINI
    vision_model: str | None = None  # empty = the provider's default

    # Backup reader, tried only if the primary one fails (busy, rate limited, quota
    # used up) - an upload then still succeeds instead of failing outright.
    # None = no fallback. A provider's own default model is rarely vision-capable
    # (e.g. Groq's is a text model), so set VISION_FALLBACK_MODEL explicitly too.
    vision_fallback_provider: ProviderName | None = None
    vision_fallback_model: str | None = None

    # A second, independent backup - tried only if both the primary and the first
    # fallback fail. Exists because a free tier's own limit can be too small for a
    # whole page's structured output (seen on Groq's per-minute output-token cap on
    # a dense exam page), not just unavailable outright. Its own key, since it is
    # typically a different provider from AI_API_KEY above (e.g. an OpenRouter
    # token, not a Groq one).
    vision_fallback_2_provider: ProviderName | None = None
    vision_fallback_2_model: str | None = None
    vision_fallback_2_api_key: str | None = None

    # Resource retrieval (RAG). Local, via sentence-transformers - not an API call, so
    # no key and no daily quota. 1024 is BAAI/bge-m3's own fixed output size, not a
    # choice: unlike the Gemini embedding this replaced, this model has no smaller
    # truncated size to opt into.
    embedding_model: str = "BAAI/bge-m3"
    embedding_dimensions: int = Field(default=1024, gt=0, le=4096)
    # Below this cosine similarity a passage is not relevant enough to ground a
    # question with - excluded, not padded in as a low-quality result.
    resource_min_similarity: float = Field(default=0.5, ge=0, le=1)
    resource_passages_per_topic: int = Field(default=2, ge=0, le=10)
    resources_dir: Path = Path("resources")  # original PDFs; never served to a browser
    max_resource_upload_mb: float = Field(default=40.0, gt=0, le=200)
    # Original past-paper PDFs - unlike resources_dir, these ARE served to students
    # (see GET /papers/{id}/file), so a student can view the real exam paper.
    papers_dir: Path = Path("papers")
    max_paper_upload_mb: float = Field(default=40.0, gt=0, le=200)
    upload_dir: Path = Path("uploads")
    max_upload_mb: float = Field(default=8.0, gt=0, le=50)

    # Verifying a generated question. The deterministic validators always run; this
    # only decides whether a second model is also asked to critique it, which costs
    # another call per question out of the same small free quota.
    verify_with_ai: bool = False
    # How many times a section may be asked for again when questions are rejected.
    # Bounded on purpose: a bad run must end with a clear error, not a loop.
    generate_max_attempts: int = Field(default=2, ge=1, le=5)
    # Ask for a paper of several sections in one call. The long instructions and the
    # resource passages are then sent once, not once per section, which keeps a paper
    # inside a small tokens-per-minute quota. false asks section by section.
    generate_in_one_call: bool = True
    # Demonstration switch, off by default. On, a question the verification rejects is
    # kept in the paper instead of dropped, and its scheme is published although the
    # validators failed it. The scheme still records that it failed, and the result
    # still names every problem - nothing is hidden, it is just not withheld. Marks
    # from such a question are not trustworthy, so this is for showing the system, not
    # for marking anybody.
    generate_keep_rejected: bool = Field(default=False)

    # Practice papers a student may generate per day. The AI quota is shared and
    # small, so one person cannot use it all up.
    practice_papers_per_day: int = Field(default=3, ge=0, le=50)
    practice_questions_at_once: int = Field(default=15, ge=1, le=60)
    # A whole-service ceiling as well. The per student cap is keyed on a name the
    # caller chooses, so on its own it stops an honest student, not a determined one.
    practice_papers_per_day_total: int = Field(default=40, ge=0, le=1000)

    # Browsers only let these origins call the API. Comma separated, never "*",
    # because the admin and teacher keys travel in headers.
    # NoDecode: read CORS_ORIGINS as plain text, not as JSON, so split_origins can see it.
    cors_origins: Annotated[list[str], NoDecode] = [
        "http://localhost:5180",
        "http://127.0.0.1:5180",
    ]

    @field_validator("cors_origins", mode="before")
    @classmethod
    def split_origins(cls, value: object) -> object:
        """CORS_ORIGINS in .env is one line: "http://a, http://b"."""
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value

    @field_validator("ai_provider", mode="before")
    @classmethod
    def accept_any_capitalisation(cls, value: object) -> object:
        """ "Groq" and "GROQ" in .env mean the same as "groq"."""
        return value.strip().lower() if isinstance(value, str) else value

    @field_validator("database_url")
    @classmethod
    def use_psycopg_driver(cls, url: str) -> str:
        """Supabase gives 'postgresql://...'. SQLAlchemy needs the driver name in the URL."""
        for prefix in ("postgres://", "postgresql://"):
            if url.startswith(prefix):
                return "postgresql+psycopg://" + url.removeprefix(prefix)
        return url


@lru_cache
def get_settings() -> Settings:
    return Settings()
