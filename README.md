# 🐝 BeeOnboard

> AI-powered onboarding assistant for IBM new hires — built for IBM hackathon.

BeeOnboard centralizes onboarding information, automatically extracts tasks from uploaded materials using AI, guides employees through their onboarding journey, and answers questions via an RAG-powered chatbot.

---

## ✨ Features

| Feature | Description |
|---|---|
| **Content Ingestion** | HR uploads PDFs or pastes onboarding URLs. AI reads and understands the content. |
| **AI Task Extraction** | Llama3 scans documents and extracts structured tasks (Day 1 / Week 1 / Month 1). |
| **Onboarding Dashboard** | Employees see tasks grouped by timeline, with progress tracking. |
| **AI Chatbot (RAG)** | Ask questions in plain English — answers come from your actual onboarding materials, not hallucinations. |

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    BeeOnboard                           │
│                                                         │
│  ┌──────────────┐          ┌────────────────────────┐  │
│  │   Next.js    │  HTTP    │    Python FastAPI       │  │
│  │   Frontend   │◄────────►│    Backend             │  │
│  │  (Port 3000) │          │    (Port 8000)          │  │
│  └──────────────┘          └────────────┬───────────┘  │
│                                         │               │
│                          ┌──────────────┼───────────┐  │
│                          │              │           │  │
│                    ┌─────▼─────┐  ┌────▼────┐      │  │
│                    │  ChromaDB │  │ SQLite  │      │  │
│                    │ (vectors) │  │ (tasks) │      │  │
│                    └─────┬─────┘  └─────────┘      │  │
│                          │                          │  │
│                    ┌─────▼─────┐                    │  │
│                    │  Ollama   │                    │  │
│                    │  Llama3   │                    │  │
│                    └───────────┘                    │  │
└─────────────────────────────────────────────────────────┘
```

### Tech Stack

**Frontend**
- Next.js 14 (App Router)
- TypeScript
- IBM Carbon Design System (`@carbon/react`)

**Backend**
- Python FastAPI
- Ollama + Llama3 (local AI inference)
- ChromaDB (vector store for RAG)
- SQLite + SQLAlchemy (task persistence)
- PyMuPDF (PDF parsing)
- BeautifulSoup4 + httpx (URL scraping)

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **Python** ≥ 3.10
- **Ollama** installed and running ([ollama.ai](https://ollama.ai))

### 1. Install Ollama & pull Llama3

```bash
# Install Ollama from https://ollama.ai
ollama pull llama3
ollama serve   # keep this running in a separate terminal
```

### 2. Start the Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Backend runs at **http://localhost:8000**
Swagger docs at **http://localhost:8000/docs**

### 3. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at **http://localhost:3000**

---

## 📖 User Flow

```
1. HR opens /upload
   └─ Uploads onboarding PDF or pastes IBM W3 URL
   └─ AI extracts tasks and creates a session

2. Employee opens /dashboard
   └─ Sees tasks grouped by Day 1 / Week 1 / Month 1
   └─ Checks off completed tasks
   └─ Watches progress ring fill up

3. Employee opens /chat
   └─ Selects their onboarding session
   └─ Asks questions like "How do I set up VPN?"
   └─ AI answers using only the uploaded onboarding content (RAG)
```

---

## 📁 Project Structure

```
BeeOnboard/
├── backend/
│   ├── main.py                 # FastAPI entrypoint, CORS, lifespan
│   ├── requirements.txt
│   └── app/
│       ├── database.py         # SQLAlchemy models (Session, Task)
│       ├── models.py           # Pydantic schemas
│       ├── ingest.py           # PDF + URL text extraction
│       ├── ai.py               # Ollama task extraction + RAG chat
│       ├── vectorstore.py      # ChromaDB wrapper
│       └── routes/
│           ├── ingest.py       # POST /api/ingest/pdf|url
│           ├── tasks.py        # GET/PATCH /api/tasks
│           ├── chat.py         # POST /api/chat
│           └── sessions.py     # GET /api/sessions
└── frontend/
    ├── app/
    │   ├── layout.tsx          # Root layout + Navbar
    │   ├── page.tsx            # Landing/home page
    │   ├── dashboard/          # Employee dashboard
    │   ├── upload/             # HR content upload
    │   └── chat/               # AI chatbot
    ├── components/
    │   ├── Navbar.tsx
    │   ├── TaskCard.tsx
    │   ├── ProgressRing.tsx
    │   └── ChatMessage.tsx
    └── lib/
        ├── api.ts              # Backend API client
        └── types.ts            # Shared TypeScript types
```

---

## 🤖 AI Details

### Task Extraction
Llama3 receives the full onboarding text and returns structured JSON:
```json
[
  {"title": "VPN Setup", "category": "Day 1", "description": "Configure IBM VPN client on your machine."},
  {"title": "Payroll Verification", "category": "Week 1", "description": "Complete payroll setup in HR portal."}
]
```

### RAG Chatbot
1. Onboarding text is chunked (~500 chars) and stored in ChromaDB with embeddings
2. On each chat message, the top-5 most relevant chunks are retrieved
3. Llama3 answers using only those chunks as context
4. This prevents hallucination — answers are grounded in actual uploaded content

### ICA Alignment
BeeOnboard aligns with **IBM Consulting Advantage (ICA)** principles:
- **Workflow orchestration** — AI-driven task pipeline from document → structured onboarding plan
- **Accelerator pattern** — reusable ingestion and extraction pipeline for any HR document
- **Augmented worker** — AI augments HR teams, not replaces them

---

## 🔌 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Health check |
| `POST` | `/api/ingest/pdf` | Upload onboarding PDF |
| `POST` | `/api/ingest/url` | Ingest onboarding URL |
| `GET` | `/api/sessions` | List all sessions |
| `GET` | `/api/sessions/{id}` | Get session with tasks |
| `GET` | `/api/tasks/{session_id}` | Get tasks for session |
| `PATCH` | `/api/tasks/{task_id}` | Update task completion |
| `POST` | `/api/chat` | Send chatbot message |

---

## 🏆 Hackathon Notes

This project demonstrates AI being used beyond a simple chatbot:
- **Document understanding** — AI reads and comprehends onboarding PDFs/pages
- **Task extraction** — AI structures raw text into actionable onboarding items
- **Summarization** — AI distills onboarding material for quick employee orientation
- **RAG-powered QA** — grounded answers from real company content
- **Workflow orchestration** — end-to-end from document upload to employee guidance

Made with ❤️ for IBM — aligning with ICA principles of AI-driven workforce acceleration.
