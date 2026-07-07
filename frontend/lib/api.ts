import { Session, Task } from './types';

const BASE = 'http://localhost:8000/api';

export async function getSessions(): Promise<Session[]> {
  const res = await fetch(`${BASE}/sessions`);
  if (!res.ok) throw new Error(`Failed to fetch sessions: ${res.statusText}`);
  return res.json();
}

export async function getSession(id: string): Promise<Session> {
  const res = await fetch(`${BASE}/sessions/${id}`);
  if (!res.ok) throw new Error(`Failed to fetch session: ${res.statusText}`);
  return res.json();
}

export async function updateTask(taskId: string, completed: boolean): Promise<Task> {
  const res = await fetch(`${BASE}/tasks/${taskId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ completed }),
  });
  if (!res.ok) throw new Error(`Failed to update task: ${res.statusText}`);
  return res.json();
}

export async function ingestPdf(
  file: File,
  sessionName: string
): Promise<{ session_id: string; task_count: number; message: string }> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('session_name', sessionName);
  const res = await fetch(`${BASE}/ingest/pdf`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error(`Failed to ingest PDF: ${res.statusText}`);
  return res.json();
}

export async function ingestUrl(
  url: string,
  sessionName: string
): Promise<{ session_id: string; task_count: number; message: string }> {
  const res = await fetch(`${BASE}/ingest/url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, session_name: sessionName }),
  });
  if (!res.ok) throw new Error(`Failed to ingest URL: ${res.statusText}`);
  return res.json();
}

export async function sendChat(
  sessionId: string,
  message: string
): Promise<{ answer: string }> {
  const res = await fetch(`${BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ session_id: sessionId, message }),
  });
  if (!res.ok) throw new Error(`Failed to send chat message: ${res.statusText}`);
  return res.json();
}
