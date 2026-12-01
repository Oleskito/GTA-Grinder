from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.db import get_db


class HealthResponse(BaseModel):
    """Response payload for the health check endpoint."""

    status: str
    database: str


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
