"""The project keeps one .env in its root folder. A plain name in it is shared by the
services; TUTOR_X is this service's own value of X and wins over the plain one.

No app import, so this runs without the database:
`pytest --noconftest tests/test_project_env.py`.
"""

from pathlib import Path

import pytest

from app.config import Settings, project_env_file

NAMES = ("DB_SCHEMA", "TUTOR_DB_SCHEMA")


@pytest.fixture(autouse=True)
def _no_outside_values(monkeypatch):
    for name in NAMES:
        monkeypatch.delenv(name, raising=False)


def read(tmp_path, lines: str) -> str:
    env_file = tmp_path / ".env"
    env_file.write_text(lines, encoding="utf-8")
    return Settings(_env_file=env_file).db_schema


def test_a_plain_name_in_the_shared_file_is_read(tmp_path):
    assert read(tmp_path, "DB_SCHEMA=shared\n") == "shared"


@pytest.mark.parametrize(
    "lines",
    ["DB_SCHEMA=shared\nTUTOR_DB_SCHEMA=mine\n", "TUTOR_DB_SCHEMA=mine\nDB_SCHEMA=shared\n"],
    ids=["plain-first", "own-first"],
)
def test_a_name_with_this_services_prefix_wins_over_the_plain_one(tmp_path, lines):
    assert read(tmp_path, lines) == "mine"


def test_the_environment_beats_the_file_whichever_name_the_file_uses(tmp_path, monkeypatch):
    monkeypatch.setenv("DB_SCHEMA", "real")

    assert read(tmp_path, "TUTOR_DB_SCHEMA=mine\n") == "real"


def test_a_prefixed_variable_beats_a_plain_one_in_the_environment(monkeypatch):
    monkeypatch.setenv("DB_SCHEMA", "shared")
    monkeypatch.setenv("TUTOR_DB_SCHEMA", "mine")

    assert Settings(_env_file=None).db_schema == "mine"


def test_the_projects_env_file_is_found_from_inside_the_project(monkeypatch):
    monkeypatch.chdir(Path(__file__).parent)

    found = project_env_file()

    assert found is not None
    assert found.name == ".env"
    assert (found.parent / "services").is_dir()


def test_no_env_file_is_read_outside_the_project(tmp_path, monkeypatch):
    """A container or an empty test folder: only the environment counts there."""
    monkeypatch.chdir(tmp_path)

    assert project_env_file() is None
