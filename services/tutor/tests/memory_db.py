"""A throwaway in-memory SQLite database with just the tables a test needs.

Never the shared database. The models live in the "support" schema, so the same name is
attached as a second in-memory database. Tables with pgvector or full-text columns
(knowledge_chunks) cannot be made here; tests fake retrieval instead.
"""

from collections.abc import Iterator
from contextlib import contextmanager

from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.db import Base

SCHEMA = Base.metadata.schema


def _attach_schema(dbapi_connection, _record) -> None:
    dbapi_connection.execute(f"ATTACH DATABASE ':memory:' AS {SCHEMA}")


@contextmanager
def memory_session(models: list[type]) -> Iterator[Session]:
    engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
    event.listen(engine, "connect", _attach_schema)
    Base.metadata.create_all(engine, tables=[model.__table__ for model in models])
    session = sessionmaker(bind=engine)()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()
