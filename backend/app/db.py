from contextlib import contextmanager
from pathlib import Path

from flask import current_app
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import DeclarativeBase, sessionmaker


class Base(DeclarativeBase):
    pass


def init_db(app):
    url = app.config["DATABASE_URL"]
    parsed = make_url(url)
    if parsed.get_backend_name() == "sqlite" and parsed.database not in (None, "", ":memory:"):
        Path(parsed.database).parent.mkdir(parents=True, exist_ok=True)

    from app.models import analysis  # noqa: F401  (importing registers the table)

    engine = create_engine(url)
    Base.metadata.create_all(engine)
    app.extensions["session_factory"] = sessionmaker(bind=engine, expire_on_commit=False)


@contextmanager
def session_scope():
    """One database session per request: commit if all went well, roll back otherwise."""
    session = current_app.extensions["session_factory"]()
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()