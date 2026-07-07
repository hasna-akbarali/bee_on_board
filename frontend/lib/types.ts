export interface Task {
  id: string;
  session_id: string;
  title: string;
  category: string; // "Day 1", "Week 1", "Month 1"
  description: string;
  completed: boolean;
  order_index: number;
}

export interface Session {
  id: string;
  name: string;
  created_at: string;
  tasks: Task[];
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}
