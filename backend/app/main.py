import os
from collections.abc import Generator
from functools import lru_cache
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import Engine, create_engine, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker


class HealthResponse(BaseModel):
    """Response payload for the health check endpoint."""

    status: str
    database: str


def get_database_url() -> str:
    """Return the database URL from environment variables."""
    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        raise RuntimeError("DATABASE_URL environment variable is not set.")
    return database_url


@lru_cache(maxsize=1)
def get_engine() -> Engine:
    """Create and cache the SQLAlchemy database engine."""
    return create_engine(get_database_url(), pool_pre_ping=True)


def get_db() -> Generator[Session, None, None]:
    """Provide a transactional database session per request."""
    session_factory = sessionmaker(bind=get_engine(), autoflush=False, autocommit=False)
    db = session_factory()
    try:
        yield db
    finally:
        db.close()


app = FastAPI(
    title="GTAGrinder API",
    version="0.1.0",
    description="Local-first backend API for gtagrinder.com",
)


@app.get("/health", response_model=HealthResponse, tags=["health"])
def health_check(db: Annotated[Session, Depends(get_db)]) -> HealthResponse:
    """Verify API availability and PostgreSQL connectivity."""
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connectivity check failed.",
        ) from exc

    return HealthResponse(status="ok", database="ok")
