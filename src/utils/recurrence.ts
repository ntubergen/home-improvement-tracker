import {DueStatus, RecurrenceType} from '../types';

export function computeNextDueDate(from: Date, recurrence: RecurrenceType): Date {
  const next = new Date(from);
  switch (recurrence) {
    case 'daily':
      next.setDate(next.getDate() + 1);
      break;
    case 'weekly':
      next.setDate(next.getDate() + 7);
      break;
    case 'monthly':
      next.setMonth(next.getMonth() + 1);
      break;
    case 'quarterly':
      next.setMonth(next.getMonth() + 3);
      break;
    case 'annually':
      next.setFullYear(next.getFullYear() + 1);
      break;
    case 'one_time':
      // One-time tasks don't advance; calling completeTask marks them done via lastCompletedDate
      break;
  }
  return next;
}

export function getDueStatus(
  nextDueDateStr: string,
  lastCompletedDate: string | null,
  recurrence: RecurrenceType,
): DueStatus {
  if (recurrence === 'one_time' && lastCompletedDate) {
    return 'completed';
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const nextDue = new Date(nextDueDateStr);
  nextDue.setHours(0, 0, 0, 0);

  const diffDays = Math.floor(
    (nextDue.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (diffDays < 0) return 'overdue';
  if (diffDays === 0) return 'due_today';
  if (diffDays <= 7) return 'due_soon';
  return 'upcoming';
}

export function formatDueDate(nextDueDateStr: string): string {
  return new Date(nextDueDateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
