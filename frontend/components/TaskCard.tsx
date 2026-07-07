import { Task } from '@/lib/types';
import { Tile, Checkbox, Tag } from '@carbon/react';
import styles from './TaskCard.module.css';

interface TaskCardProps {
  task: Task;
  onToggle: (id: string, completed: boolean) => void;
}

function getCategoryTagType(
  category: string
): 'blue' | 'green' | 'purple' | 'gray' {
  switch (category) {
    case 'Day 1':
      return 'blue';
    case 'Week 1':
      return 'green';
    case 'Month 1':
      return 'purple';
    default:
      return 'gray';
  }
}

export default function TaskCard({ task, onToggle }: TaskCardProps) {
  return (
    <Tile className={`${styles.card} ${task.completed ? styles.completed : ''}`}>
      <div className={styles.header}>
        <Checkbox
          id={`task-${task.id}`}
          labelText=""
          checked={task.completed}
          onChange={(_: React.ChangeEvent<HTMLInputElement>, { checked }: { checked: boolean }) =>
            onToggle(task.id, checked)
          }
          className={styles.checkbox}
        />
        <div className={styles.content}>
          <p className={`${styles.title} ${!task.completed ? styles.boldTitle : styles.doneTitle}`}>
            {task.title}
          </p>
          <p className={styles.description}>{task.description}</p>
        </div>
        <Tag type={getCategoryTagType(task.category)} className={styles.tag}>
          {task.category}
        </Tag>
      </div>
    </Tile>
  );
}
