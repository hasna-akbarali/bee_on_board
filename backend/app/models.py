from datetime import datetime
from typing import List

from pydantic import BaseModel


class TaskOut(BaseModel):
    id: str
    session_id: str
    title: str
    category: str
    description: str
    completed: bool
    order_index: int

    model_config = {"from_attributes": True}


class TaskUpdate(BaseModel):
    completed: bool


class ChatRequest(BaseModel):
    session_id: str
    message: str


class ChatResponse(BaseModel):
    answer: str


class IngestResponse(BaseModel):
    session_id: str
    task_count: int
    message: str


class SessionOut(BaseModel):
    id: str
    name: str
    created_at: datetime
    tasks: List[TaskOut]

    model_config = {"from_attributes": True}
