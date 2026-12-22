from functools import lru_cache
from pathlib import Path

from pydantic import AnyHttpUrl, Field, model_validator
from pydantic_settings import (
    BaseSettings,
    DotEnvSettingsSource,
    EnvSettingsSource,
    PydanticBaseSettingsSource,
    SettingsConfigDict,
)

# The whole project keeps one .env, in its root folder. A name there that two services
# use differently carries the service's name in front, e.g. PLANNING_INTEGRATION_KEY_COMPONENT1.
# The name with this prefix wins over the plain one.
OWN_PREFIX = "PLANNING_"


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
    database_url: str
    supabase_jwt_secret: str = ""
    supabase_url: str = ""
    supabase_jwks_url: str = ""
    ingest_api_key: str
    # SEC-008: one key per calling component, sent as X-Integration-Key (the header assessment
    # and support use). INGEST_API_KEY stays the operator's key (and is accepted on the old
    # X-API-Key header for one release).
    integration_key_component1: str = ""  # virtual lab
    integration_key_component2: str = ""  # assessment
    integration_key_component4: str = ""  # tutor / support
    # development | test | production. Production refuses demo mode (below).
    environment: str = "development"
    # Demo routes take a student id from the URL (gated by INGEST_API_KEY and an
    # allowlist): for local demonstrations only, never in production.
    demo_mode: bool = False
    # Comma-separated frontend origins allowed to call the API (CORS),
    # e.g. "http://localhost:5173,https://alstudyhub.example.lk".
    cors_origins: str = "http://localhost:5173"
    demo_student_ids: str = ""
    model_dir: Path = Path("models")
    assessment_service_url: AnyHttpUrl | None = None
    assessment_service_api_key: str | None = None
    # DAT-010 finalized-mark pull: pages per run and events per page (the producer caps at 2000).
    assessment_feed_max_pages: int = Field(default=20, ge=1, le=200)
    assessment_feed_page_size: int = Field(default=500, ge=1, le=2000)
    # Worker mode (`python -m scripts.pull_assessment_marks --loop`): seconds between pulls.
    assessment_feed_interval_seconds: float = Field(default=300, ge=10, le=86400)
    assessment_feed_jitter_seconds: float = Field(default=30, ge=0, le=3600)
    hybrid_model_enabled: bool = False
    hybrid_model_stacking_weight: float = 0.35
    hybrid_model_max_history: int = 24
    # Minutes after a session ends before an untouched task counts as missed.
    # Set e.g. MISSED_GRACE_MINUTES=0.5 to demo the missed flow live.
    missed_grace_minutes: float = 30
    # Daily motivation messages. Defaults to shared/contracts/motivation_messages.json
    # in the repository; in Docker, mount that folder and point this at it.
    motivation_messages_path: Path | None = None
    # Optional well-being hook ("package.module:function"). The function gets a
    # student ID and returns True when the student is flagged as highly
    # stressed; the motivation card is then skipped.
    motivation_stress_hook: str = ""

    model_config = SettingsConfigDict(
        env_file=project_env_file(),
        env_file_encoding="utf-8",
        env_ignore_empty=True,
        extra="ignore",
    )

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
    def _integration_keys_are_long_enough(self) -> "Settings":
        for name in (
            "integration_key_component1",
            "integration_key_component2",
            "integration_key_component4",
        ):
            value = getattr(self, name)
            if value and len(value) < 16:
                raise ValueError(f"{name.upper()} must be at least 16 characters")
        return self

    @model_validator(mode="after")
    def _no_demo_mode_in_production(self) -> "Settings":
        if self.demo_mode and self.environment.strip().lower() == "production":
            raise ValueError("DEMO_MODE must not be true when ENVIRONMENT=production")
        return self

    @property
    def allowed_cors_origins(self) -> list[str]:
        return [origin.strip().rstrip("/") for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def allowed_demo_student_ids(self) -> set[str]:
        return {student_id.strip() for student_id in self.demo_student_ids.split(",") if student_id.strip()}


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
