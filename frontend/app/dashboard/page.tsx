'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Button, Loading, Tag } from '@carbon/react';
import { Chat } from '@carbon/icons-react';
import { getSessions, getSession, updateTask } from '@/lib/api';
import { Session, Task } from '@/lib/types';
import TaskCard from '@/components/TaskCard';
import ProgressRing from '@/components/ProgressRing';
import styles from './page.module.css';

const CATEGORY_ORDER = ['Day 1', 'Week 1', 'Month 1'];

function groupTasksByCategory(tasks: Task[]): Record<string, Task[]> {
  const groups: Record<string, Task[]> = {};
  for (const task of tasks) {
    const cat = task.category || 'Other';
    if (!groups[cat]) groups[cat] = [];
    groups[cat].push(task);
  }
  for (const cat of Object.keys(groups)) {
    groups[cat].sort((a, b) => a.order_index - b.order_index);
  }
  return groups;
}

function getSortedCategories(groups: Record<string, Task[]>): string[] {
  const known = CATEGORY_ORDER.filter((c) => groups[c]);
  const other = Object.keys(groups).filter((c) => !CATEGORY_ORDER.includes(c));
  return [...known, ...other];
}

const CATEGORY_TAG: Record<string, 'blue' | 'green' | 'purple' | 'gray'> = {
  'Day 1': 'blue',
  'Week 1': 'green',
  'Month 1': 'purple',
};

export default function DashboardPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [noContent, setNoContent] = useState(false);

  // Load the most recently created session on mount
  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const sessions = await getSessions();
        if (sessions.length === 0) {
          setNoContent(true);
          return;
        }
        // Sessions are returned newest-first from the API; use index 0
        const latest = sessions[0];
        const full = await getSession(latest.id);
        setSession(full);
        setTasks(full.tasks ?? []);
      } catch {
        setNoContent(true);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleToggle = useCallback(async (taskId: string, completed: boolean) => {
    try {
      const updated = await updateTask(taskId, completed);
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch {
      // no-op — checkbox will visually revert when state is not updated
    }
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <div className={styles.loadingWrapper}>
          <Loading small withOverlay={false} description="Loading your onboarding..." />
          <span>Loading your onboarding plan...</span>
        </div>
      </div>
    );
  }

  if (noContent || !session) {
    return (
      <div className="page-container">
        <div className={styles.emptyState}>
          <span className={styles.emptyEmoji}>🐝</span>
          <h2 className={styles.emptyTitle}>No onboarding plan yet</h2>
          <p className={styles.emptyText}>
            Your HR team hasn't uploaded onboarding content yet. Check back soon!
          </p>
        </div>
      </div>
    );
  }

  const completedCount = tasks.filter((t) => t.completed).length;
  const totalCount = tasks.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const taskGroups = groupTasksByCategory(tasks);
  const sortedCategories = getSortedCategories(taskGroups);

  return (
    <div className="page-container">
      {/* Page header */}
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>My Onboarding Dashboard</h1>
          <p className={styles.pageSubtitle}>{session.name}</p>
        </div>
        <Link href="/chat">
          <Button kind="ghost" renderIcon={Chat} size="sm">
            Ask AI Assistant
          </Button>
        </Link>
      </div>

      {/* Progress summary bar */}
      <div className={styles.progressBar}>
        <div className={styles.progressLeft}>
          <ProgressRing percent={progressPercent} size={88} />
          <div>
            <p className={styles.progressHeading}>Overall Progress</p>
            <p className={styles.progressStats}>
              {completedCount} of {totalCount} tasks completed
            </p>
            <div className={styles.categoryPills}>
              {sortedCategories.map((cat) => {
                const done = taskGroups[cat].filter((t) => t.completed).length;
                const total = taskGroups[cat].length;
                return (
                  <Tag key={cat} type={CATEGORY_TAG[cat] ?? 'gray'} size="sm">
                    {cat}: {done}/{total}
                  </Tag>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Task groups */}
      <div className={styles.taskGroups}>
        {sortedCategories.map((category) => (
          <div key={category} className={styles.categorySection}>
            <div className={styles.categoryHeader}>
              <h2 className={styles.categoryTitle}>{category}</h2>
              <Tag type={CATEGORY_TAG[category] ?? 'gray'} size="sm">
                {taskGroups[category].filter((t) => t.completed).length}/
                {taskGroups[category].length} done
              </Tag>
            </div>
            {taskGroups[category].map((task) => (
              <TaskCard key={task.id} task={task} onToggle={handleToggle} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
