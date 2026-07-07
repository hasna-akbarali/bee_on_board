import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

logging.basicConfig(level=logging.INFO)

from app.database import Base, engine
from app.routes import chat, ingest, sessions, tasks


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure all tables exist on startup
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="BeeOnboard API",
    description="AI-powered onboarding assistant backend",
    version="0.1.0",
    lifespan=lifespan,
)

# ── CORS ──────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(ingest.router, prefix="/api/ingest", tags=["ingest"])
app.include_router(tasks.router,  prefix="/api/tasks",  tags=["tasks"])
app.include_router(chat.router,   prefix="/api/chat",   tags=["chat"])
app.include_router(sessions.router, prefix="/api/sessions", tags=["sessions"])


# ── Health check ──────────────────────────────────────────────────────────────
@app.get("/api/health", tags=["health"])
def health():
    return {"status": "ok"}
