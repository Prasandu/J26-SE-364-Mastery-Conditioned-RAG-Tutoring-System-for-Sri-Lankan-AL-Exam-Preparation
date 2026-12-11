"""Shared test setup for the assessment service.

Every test runs offline. The developer's .env is NOT read at all: Settings uses
env_ignore_empty=True, so blanking a key in the environment would silently fall back
to the real key in .env. With .env switched off, the app gets a throwaway SQLite
database and no AI provider, reader or Supabase project - nothing here can reach a
real service or spend a paid API quota.
"""

import os

os.environ["DATABASE_URL"] = "sqlite://"
os.environ["APP_ENV"] = "test"

from app.config import Settings  # noqa: E402  (light: no app modules imported yet)

Settings.model_config["env_file"] = None

import copy  # noqa: E402

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

from app.config import get_settings  # noqa: E402
from app.db import create_all_tables, get_db, make_engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models import User, UserRole  # noqa: E402
from app.seed import SAMPLE_PAPER, SAMPLE_SCHEME, create_sample_paper, ensure_sample_topics  # noqa: E402
from app.services import auth as auth_service  # noqa: E402
from app.services.auth import hash_password  # noqa: E402

# Many tests log a user in (see `client`, below) - bcrypt's real cost factor would
# add real minutes to the suite for no security benefit in a throwaway test database.
# Production is unaffected: this only ever changes the module-level default inside
# this test process. See app/services/auth.py.
auth_service.BCRYPT_ROUNDS = 4

JWT_SECRET = "test-jwt-secret-at-least-32-characters-long"


@pytest.fixture
def db_session():
    """A fresh in-memory database for each test, so tests never touch the real database."""
    engine = make_engine("sqlite://", poolclass=StaticPool)
    create_all_tables(engine)
    session_factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    with session_factory() as session:
        yield session


DEFAULT_STUDENT = "test-client@example.com"
DEFAULT_PASSWORD = "a-strong-password"


@pytest.fixture
def anon(db_session):
    """A client that is not signed in at all - for the handful of tests that need
    that specifically (see client, below, for why most tests do not use this)."""
    app.dependency_overrides[get_db] = lambda: db_session
    app.dependency_overrides[get_settings] = lambda: Settings(_env_file=None, jwt_secret=JWT_SECRET)
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def client(anon):
    """A client signed in as a default student.

    Almost everything student-facing (starting an attempt, practice papers, "my
    results") needs a real signed-in account now - see app/security.py. Logging one
    in here, once, means the hundreds of existing tests that call these endpoints as
    "the student" do not each need their own login step.
    """
    registration = {"email": DEFAULT_STUDENT, "name": "Test Student", "password": DEFAULT_PASSWORD}
    anon.post("/auth/register", json=registration)
    login = {"email": DEFAULT_STUDENT, "password": DEFAULT_PASSWORD}
    token = anon.post("/auth/login", json=login).json()["access_token"]
    # A separate instance from `anon`, not that same object with a header bolted on -
    # otherwise a test that asks for both ends up with one client wearing two hats.
    return TestClient(app, headers={"Authorization": f"Bearer {token}"})


def login_as(email: str, password: str = DEFAULT_PASSWORD) -> TestClient:
    """A second signed-in student, distinct from `client`'s default - for a test that
    specifically needs two different students (e.g. proving one cannot see another's
    work). Registers the account first if it does not already exist."""
    bare = TestClient(app)
    bare.post("/auth/register", json={"email": email, "name": "Test Student", "password": password})
    token = bare.post("/auth/login", json={"email": email, "password": password}).json()["access_token"]
    return TestClient(app, headers={"Authorization": f"Bearer {token}"})


@pytest.fixture
def use_settings(client):
    """Change settings for one test, e.g. use_settings(ai_cross_check=False)."""

    def apply(**values):
        defaults = {"jwt_secret": JWT_SECRET}
        app.dependency_overrides[get_settings] = lambda: Settings(
            _env_file=None, **(defaults | values)
        )

    return apply


@pytest.fixture
def admin(client, db_session):
    """Client signed in as a real admin account - the only way into /admin now."""
    return logged_in_as(client, db_session, UserRole.ADMIN)


@pytest.fixture
def teacher(client, db_session):
    """Client signed in as a real teacher account - the only way into /review now."""
    return logged_in_as(client, db_session, UserRole.TEACHER)


@pytest.fixture
def sample_paper(db_session):
    """The published sample paper with a published v1 marking scheme."""
    return create_sample_paper(db_session)


@pytest.fixture
def qid(sample_paper) -> dict[tuple[str, str], int]:
    """Sample paper question ids by (section code, full label), e.g. qid["II-A", "1(b)"]."""
    return {(q.section.code, q.full_label): q.id for q in sample_paper.iter_questions()}


@pytest.fixture
def sample_topics(db_session):
    ensure_sample_topics(db_session)


@pytest.fixture
def paper_payload():
    """A valid paper body for POST /admin/papers. Safe to change in a test."""
    return copy.deepcopy(SAMPLE_PAPER) | {"title": "Draft test paper"}


@pytest.fixture
def scheme_payload():
    """A valid marking scheme body for the paper above. Safe to change in a test."""
    return copy.deepcopy(SAMPLE_SCHEME)


def logged_in_as(client, db_session, role: UserRole) -> TestClient:
    """A client authenticated as a freshly made user of the given role.

    Made straight in the database, not through POST /auth/register, since a public
    registration can only ever produce a student (see app/models/users.py) - a
    teacher or admin account is something a test sets up directly, the same way a
    real one is made by promotion or app/create_admin.py, never by signing up.
    """
    email = f"test-{role.value}@example.com"
    password = "a-strong-password"
    db_session.add(User(email=email, name="Test User", password_hash=hash_password(password), role=role))
    db_session.commit()

    token = client.post("/auth/login", json={"email": email, "password": password}).json()["access_token"]
    return TestClient(app, headers={"Authorization": f"Bearer {token}"})


@pytest.fixture
def student_user(client, db_session):
    """A logged-in student - the default role every registration gets."""
    return logged_in_as(client, db_session, UserRole.STUDENT)


@pytest.fixture
def teacher_user(client, db_session):
    return logged_in_as(client, db_session, UserRole.TEACHER)


@pytest.fixture
def admin_user(client, db_session):
    return logged_in_as(client, db_session, UserRole.ADMIN)


@pytest.fixture
def draft_paper(admin, sample_topics, paper_payload) -> dict:
    response = admin.post("/admin/papers", json=paper_payload)
    assert response.status_code == 201, response.json()
    return response.json()

