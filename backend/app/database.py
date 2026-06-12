from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session, declarative_base
from sqlalchemy.pool import NullPool
from typing import Generator
import logging

logger = logging.getLogger(__name__)

# We import settings lazily to allow the module to be imported without a .env file in tests
def _get_database_url() -> str:
    from app.config import settings
    return settings.DATABASE_URL


Base = declarative_base()

# Engine and SessionLocal are created lazily on first use
_engine = None
_SessionLocal = None


def get_engine():
    global _engine
    if _engine is None:
        database_url = _get_database_url()
        # Convert asyncpg URL to psycopg2 for sync SQLAlchemy if needed
        if database_url.startswith("postgresql+asyncpg://"):
            database_url = database_url.replace("postgresql+asyncpg://", "postgresql+psycopg2://", 1)
        elif database_url.startswith("postgres://"):
            # Neon uses postgres:// shorthand
            database_url = database_url.replace("postgres://", "postgresql+psycopg2://", 1)
        _engine = create_engine(
            database_url,
            pool_pre_ping=True,
            pool_size=5,
            max_overflow=10,
            echo=False,
        )
    return _engine


def get_session_local():
    global _SessionLocal
    if _SessionLocal is None:
        _SessionLocal = sessionmaker(
            autocommit=False,
            autoflush=False,
            bind=get_engine(),
        )
    return _SessionLocal


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency: yields a SQLAlchemy Session and ensures it is closed."""
    SessionLocal = get_session_local()
    db: Session = SessionLocal()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def init_db() -> None:
    """Create all tables defined in Base.metadata if they don't exist yet."""
    # Import all models so their tables are registered on Base.metadata
    from app.models import battery, alert, prediction, simulation  # noqa: F401

    engine = get_engine()
    try:
        Base.metadata.create_all(bind=engine)
        logger.info("Database tables created / verified successfully.")
    except Exception as exc:
        logger.error("Failed to initialise database: %s", exc)
        raise
