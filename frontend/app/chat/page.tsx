'use client';

import { useState, useEffect, useRef } from 'react';
import { Button, TextInput, Tag, Loading } from '@carbon/react';
import { SendAlt } from '@carbon/icons-react';
import { getSessions, sendChat } from '@/lib/api';
import { ChatMessage as ChatMessageType } from '@/lib/types';
import ChatMessage from '@/components/ChatMessage';
import styles from './page.module.css';

const WELCOME_MESSAGE: ChatMessageType = {
  role: 'assistant',
  content:
    "Hi! I'm your BeeOnboard AI assistant. Ask me anything about your onboarding materials, tasks, or IBM resources.",
};

const SUGGESTIONS = [
  'What should I complete today?',
  'How do I set up VPN?',
  'What mandatory training is pending?',
  'Summarize my onboarding tasks',
];

export default function ChatPage() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageType[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingSession, setLoadingSession] = useState(true);
  const [noSession, setNoSession] = useState(false);
  const chatWindowRef = useRef<HTMLDivElement>(null);

  // Silently resolve the latest session on mount
  useEffect(() => {
    async function resolveSession() {
      try {
        const sessions = await getSessions();
        if (sessions.length === 0) {
          setNoSession(true);
        } else {
          setSessionId(sessions[0].id);
        }
      } catch {
        setNoSession(true);
      } finally {
        setLoadingSession(false);
      }
    }
    resolveSession();
  }, []);

  // Auto-scroll on new messages
  useEffect(() => {
    if (chatWindowRef.current) {
      chatWindowRef.current.scrollTop = chatWindowRef.current.scrollHeight;
    }
  }, [messages, sending]);

  async function handleSend(messageText?: string) {
    const text = (messageText ?? input).trim();
    if (!text || sending || !sessionId) return;

    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setInput('');
    setSending(true);

    try {
      const { answer } = await sendChat(sessionId, text);
      setMessages((prev) => [...prev, { role: 'assistant', content: answer }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Sorry, I ran into an error. Please try again.' },
      ]);
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  if (loadingSession) {
    return (
      <div className="page-container">
        <div className={styles.loadingWrapper}>
          <Loading small withOverlay={false} description="Loading..." />
          <span>Connecting to your onboarding materials...</span>
        </div>
      </div>
    );
  }

  if (noSession) {
    return (
      <div className="page-container">
        <div className={styles.noSession}>
          <span style={{ fontSize: '3rem' }}>🐝</span>
          <p style={{ fontWeight: 600, color: '#161616', margin: '0.75rem 0 0.25rem' }}>
            No onboarding content yet
          </p>
          <p style={{ color: '#6f6f6f', margin: 0 }}>
            HR needs to upload onboarding materials before the AI assistant becomes available.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>🐝 AI Onboarding Assistant</h1>
        <p className={styles.pageSubtitle}>
          Ask anything about your onboarding — I'll answer using your actual IBM onboarding materials.
        </p>
      </div>

      <div className={styles.chatLayout}>
        {/* Sidebar */}
        <aside className={styles.sidebar}>
          <div className={styles.sidebarCard}>
            <p className={styles.sidebarTitle}>Suggested Questions</p>
            <div className={styles.suggestionsGrid}>
              {SUGGESTIONS.map((s) => (
                <Tag
                  key={s}
                  type="blue"
                  className={styles.suggestionChip}
                  onClick={() => handleSend(s)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e: React.KeyboardEvent) => {
                    if (e.key === 'Enter') handleSend(s);
                  }}
                >
                  {s}
                </Tag>
              ))}
            </div>
          </div>

          <div className={styles.sidebarCard}>
            <p className={styles.sidebarTitle}>Tips</p>
            <p style={{ fontSize: '0.8125rem', color: '#525252', margin: 0, lineHeight: 1.6 }}>
              Ask about specific tasks, deadlines, tools to install, training to complete,
              or team members to meet.
            </p>
          </div>
        </aside>

        {/* Chat panel */}
        <div className={styles.chatPanel}>
          <div className={styles.chatWindow} ref={chatWindowRef}>
            {messages.map((msg, i) => (
              <ChatMessage key={i} message={msg} />
            ))}

            {sending && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                <p style={{ fontSize: '0.75rem', fontWeight: 600, color: '#6f6f6f', margin: '0 0 0.25rem 0.5rem' }}>
                  🐝 BeeOnboard AI
                </p>
                <div className={styles.typingIndicator}>
                  <span>Thinking</span>
                  <span className={styles.typingDot} />
                  <span className={styles.typingDot} />
                  <span className={styles.typingDot} />
                </div>
              </div>
            )}
          </div>

          <div className={styles.chatInputArea}>
            <div className={styles.chatInputField}>
              <TextInput
                id="chat-input"
                labelText=""
                hideLabel
                placeholder="Ask a question about your onboarding..."
                value={input}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={sending}
              />
            </div>
            <Button
              className={styles.sendButton}
              kind="primary"
              renderIcon={SendAlt}
              onClick={() => handleSend()}
              disabled={sending || !input.trim()}
              iconDescription="Send message"
            >
              Send
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
