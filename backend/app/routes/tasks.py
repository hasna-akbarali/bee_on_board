from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import Task, get_db
from ..models import TaskOut, TaskUpdate

router = APIRouter()


@router.get("/{session_id}", response_model=list[TaskOut])
def get_tasks(session_id: str, db: Session = Depends(get_db)):
    """Return all tasks for a session ordered by order_index."""
    tasks = (
        db.query(Task)
        .filter(Task.session_id == session_id)
        .order_by(Task.order_index)
        .all()
    )
    return tasks


@router.patch("/{task_id}", response_model=TaskOut)
def update_task(task_id: str, body: TaskUpdate, db: Session = Depends(get_db)):
    """Toggle or set the completed status of a single task."""
    task = db.query(Task).filter(Task.id == task_id).first()
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found.")
    task.completed = body.completed
    db.commit()
    db.refresh(task)
    return task
