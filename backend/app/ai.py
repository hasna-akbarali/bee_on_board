import asyncio
import json
import re

import ollama

MODEL = "llama3"

_EXTRACT_TASKS_PROMPT = """\
You are an expert onboarding coordinator. Given the following onboarding document text, \
extract a list of concrete onboarding tasks a new employee should complete.

Return ONLY a valid JSON array — no markdown fences, no explanation — in this exact shape:
[
  {{"title": "Short task title", "category": "Day 1", "description": "What the employee should do"}},
  ...
]

Categories must be one of: "Day 1", "Week 1", "Month 1".

Document text:
{text}
"""

_CHAT_SYSTEM_PROMPT = (
    "You are BeeOnboard, a helpful onboarding assistant. "
    "Answer questions clearly and concisely using ONLY the provided context "
    "from the company's onboarding materials. "
    "If the answer cannot be found in the context, say so honestly."
)


def _sync_extract_tasks(text: str) -> list[dict]:
    prompt = _EXTRACT_TASKS_PROMPT.format(text=text[:12000])  # guard token limit
    response = ollama.chat(
        model=MODEL,
        messages=[{"role": "user", "content": prompt}],
    )
    # Ollama SDK ≥0.2 returns an object; older versions return a dict — handle both
    msg = response.message if hasattr(response, "message") else response["message"]
    raw = msg.content if hasattr(msg, "content") else msg["content"]

    # Strip markdown fences (```json ... ``` or ``` ... ```)
    raw = re.sub(r"```(?:json)?", "", raw).strip().rstrip("`").strip()

    try:
        tasks = json.loads(raw)
        if isinstance(tasks, list):
            return tasks
        return []
    except json.JSONDecodeError:
        # Attempt to salvage the first JSON array found in the response
        match = re.search(r"\[.*?\]", raw, re.DOTALL)
        if match:
            try:
                tasks = json.loads(match.group())
                if isinstance(tasks, list):
                    return tasks
            except json.JSONDecodeError:
                pass
        return []


async def extract_tasks(text: str) -> list[dict]:
    """Extract onboarding tasks from document text using Llama3 via Ollama."""
    return await asyncio.to_thread(_sync_extract_tasks, text)


def _sync_chat_rag(session_id: str, message: str, context: str) -> str:
    user_content = f"Context:\n{context}\n\nQuestion: {message}"
    response = ollama.chat(
        model=MODEL,
        messages=[
            {"role": "system", "content": _CHAT_SYSTEM_PROMPT},
            {"role": "user", "content": user_content},
        ],
    )
    msg = response.message if hasattr(response, "message") else response["message"]
    return msg.content if hasattr(msg, "content") else msg["content"]


async def chat_rag(session_id: str, message: str, chroma_client) -> str:
    """Answer a question using RAG: retrieve relevant chunks then ask Llama3."""
    from .vectorstore import query_chunks  # local import to avoid circular deps

    docs = query_chunks(chroma_client, session_id, message, n=5)
    context = "\n\n---\n\n".join(docs) if docs else "No context available."
    return await asyncio.to_thread(_sync_chat_rag, session_id, message, context)
