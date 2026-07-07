from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import OnboardingSession, Task, get_db
from ..models import SessionOut, TaskOut

router = APIRouter()


@router.get("", response_model=list[SessionOut])
def list_sessions(db: Session = Depends(get_db)):
    """Return all sessions with their tasks."""
    sessions = db.query(OnboardingSession).order_by(OnboardingSession.created_at.desc()).all()
    result = []
    for s in sessions:
        tasks = (
            db.query(Task)
            .filter(Task.session_id == s.id)
            .order_by(Task.order_index)
            .all()
        )
        result.append(
            SessionOut(
                id=s.id,
                name=s.name,
                created_at=s.created_at,
                tasks=[TaskOut.model_validate(t) for t in tasks],
            )
        )
    return result


@router.get("/{session_id}", response_model=SessionOut)
def get_session(session_id: str, db: Session = Depends(get_db)):
    """Return a single session with all its tasks."""
    session = db.query(OnboardingSession).filter(OnboardingSession.id == session_id).first()
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found.")

    tasks = (
        db.query(Task)
        .filter(Task.session_id == session_id)
        .order_by(Task.order_index)
        .all()
    )
    return SessionOut(
        id=session.id,
        name=session.name,
        created_at=session.created_at,
        tasks=[TaskOut.model_validate(t) for t in tasks],
    )
