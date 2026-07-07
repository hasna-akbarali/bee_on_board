import logging
import uuid

from fastapi import APIRouter, Depends, Form, HTTPException, UploadFile
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..ai import extract_tasks
from ..database import OnboardingSession, Task, get_db
from ..ingest import ingest_pdf, ingest_url
from ..models import IngestResponse
from ..vectorstore import get_chroma_client, store_chunks

logger = logging.getLogger(__name__)
router = APIRouter()

# All HR uploads go into one shared session so new hires always see a
# single unified task list.
SHARED_SESSION_ID = "shared-onboarding-plan"
SHARED_SESSION_NAME = "IBM Onboarding Plan"


def _ensure_shared_session(db: Session) -> None:
    """Create the shared session row if it doesn't exist yet."""
    exists = (
        db.query(OnboardingSession)
        .filter(OnboardingSession.id == SHARED_SESSION_ID)
        .first()
    )
    if not exists:
        db.add(OnboardingSession(id=SHARED_SESSION_ID, name=SHARED_SESSION_NAME))
        db.commit()


# ── PDF upload ──────────────────────────────────────────────────────────────

@router.post("/pdf", response_model=IngestResponse)
async def ingest_pdf_endpoint(
    file: UploadFile,
    session_name: str = Form(...),
    db: Session = Depends(get_db),
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted.")

    file_bytes = await file.read()
    logger.info("Ingesting PDF: %s (%d bytes)", file.filename, len(file_bytes))
    text = await ingest_pdf(file_bytes, file.filename)
    logger.info("PDF extracted %d characters of text", len(text))

    _ensure_shared_session(db)
    new_tasks = await _append_tasks(db, SHARED_SESSION_ID, text)
    logger.info("Extracted %d tasks from PDF", len(new_tasks))

    total = db.query(Task).filter(Task.session_id == SHARED_SESSION_ID).count()
    return IngestResponse(
        session_id=SHARED_SESSION_ID,
        task_count=total,
        message=f"PDF processed. Added {len(new_tasks)} new tasks.",
    )


# ── URL ingest ───────────────────────────────────────────────────────────────

class URLIngestRequest(BaseModel):
    url: str
    session_name: str


@router.post("/url", response_model=IngestResponse)
async def ingest_url_endpoint(
    body: URLIngestRequest,
    db: Session = Depends(get_db),
):
    logger.info("Fetching URL: %s", body.url)
    try:
        text = await ingest_url(body.url)
    except Exception as exc:
        logger.error("URL fetch failed: %s", exc)
        raise HTTPException(status_code=422, detail=f"Failed to fetch URL: {exc}")

    logger.info("URL scraped %d characters of text", len(text))
    if len(text) < 50:
        raise HTTPException(
            status_code=422,
            detail="Page returned too little content. It may require login or block scrapers.",
        )

    _ensure_shared_session(db)
    new_tasks = await _append_tasks(db, SHARED_SESSION_ID, text)
    logger.info("Extracted %d tasks from URL", len(new_tasks))

    total = db.query(Task).filter(Task.session_id == SHARED_SESSION_ID).count()
    return IngestResponse(
        session_id=SHARED_SESSION_ID,
        task_count=total,
        message=f"URL processed. Added {len(new_tasks)} new tasks.",
    )


# ── Shared helper ─────────────────────────────────────────────────────────────

async def _append_tasks(db: Session, session_id: str, text: str) -> list:
    """Extract tasks from text and append them to an existing session."""
    # Store new chunks in ChromaDB (upsert is safe — existing chunks stay)
    chroma = get_chroma_client()
    store_chunks(chroma, session_id, text)

    # Find highest existing order_index so new tasks are appended after old ones
    from sqlalchemy import func
    max_idx = db.query(func.max(Task.order_index)).filter(
        Task.session_id == session_id
    ).scalar()
    next_idx = (max_idx + 1) if max_idx is not None else 0

    # Extract tasks via LLM
    raw_tasks: list[dict] = await extract_tasks(text)

    new_tasks = []
    for offset, task_data in enumerate(raw_tasks):
        task = Task(
            id=str(uuid.uuid4()),
            session_id=session_id,
            title=task_data.get("title", "Untitled task"),
            category=task_data.get("category", "Day 1"),
            description=task_data.get("description", ""),
            completed=False,
            order_index=next_idx + offset,
        )
        db.add(task)
        new_tasks.append(task)

    db.commit()
    return new_tasks
