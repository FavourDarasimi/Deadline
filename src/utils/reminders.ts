import {
  addDays,
  differenceInCalendarDays,
  differenceInHours,
  differenceInMinutes,
  format,
  isPast,
  set,
  startOfDay,
  subDays,
  subHours,
} from 'date-fns';

import type { DeadlineItem, ReminderFrequency } from '@/types/deadline';

export const MAX_SCHEDULED_REMINDERS = 7;

/**
 * Parse "HH:mm" into { hours, minutes }, falling back to 09:00.
 */
export function parseReminderTime(reminderTime: string): { hours: number; minutes: number } {
  const match = /^(\d{1,2}):(\d{2})$/.exec(reminderTime);
  if (!match) return { hours: 9, minutes: 0 };
  const hours = Math.min(23, Math.max(0, Number(match[1])));
  const minutes = Math.min(59, Math.max(0, Number(match[2])));
  return { hours, minutes };
}

/**
 * Format "HH:mm" for display, e.g. "9:00 AM".
 */
export function formatReminderTimeLabel(reminderTime: string): string {
  const { hours, minutes } = parseReminderTime(reminderTime);
  const d = set(new Date(), { hours, minutes, seconds: 0, milliseconds: 0 });
  return format(d, 'h:mm a');
}

/**
 * Default due date: tomorrow at 11:59 PM.
 */
export function getDefaultDueDate(): Date {
  const tomorrow = addDays(new Date(), 1);
  return set(tomorrow, { hours: 23, minutes: 59, seconds: 0, milliseconds: 0 });
}

/**
 * Compute up to MAX_SCHEDULED_REMINDERS future reminder Date objects for an item.
 */
export function computeReminderDates(
  dueAtIso: string,
  frequency: ReminderFrequency,
  reminderTime: string,
  now: Date = new Date()
): Date[] {
  const dueDate = new Date(dueAtIso);
  if (Number.isNaN(dueDate.getTime()) || dueDate <= now) {
    return [];
  }

  const { hours, minutes } = parseReminderTime(reminderTime);
  const applyTime = (day: Date) =>
    set(day, { hours, minutes, seconds: 0, milliseconds: 0 });

  const candidates: Date[] = [];

  if (frequency === 'dayBefore') {
    const target = subHours(dueDate, 24);
    if (target > now) {
      candidates.push(target);
    }
    return candidates;
  }

  const todayStart = startOfDay(now);
  const dueDayStart = startOfDay(dueDate);

  if (frequency === 'daily') {
    let cursor = todayStart;
    while (cursor <= dueDayStart && candidates.length < MAX_SCHEDULED_REMINDERS) {
      const candidate = applyTime(cursor);
      if (candidate > now && candidate <= dueDate) {
        candidates.push(candidate);
      }
      cursor = addDays(cursor, 1);
    }
    return candidates;
  }

  // 'every2days': counted back from the due day (due day, 2 days before, 4 days before, ...)
  const backwards: Date[] = [];
  let cursor = dueDayStart;
  while (cursor >= todayStart) {
    const candidate = applyTime(cursor);
    if (candidate > now && candidate <= dueDate) {
      backwards.push(candidate);
    }
    cursor = subDays(cursor, 2);
  }

  backwards.reverse();
  return backwards.slice(0, MAX_SCHEDULED_REMINDERS);
}

/**
 * Human-readable relative due label for cards and notifications.
 */
export function formatRelativeDue(dueAtIso: string, now: Date = new Date()): string {
  const due = new Date(dueAtIso);
  if (Number.isNaN(due.getTime())) return '';

  const overdue = isPast(due);
  if (overdue) {
    const mins = Math.max(1, differenceInMinutes(now, due));
    if (mins < 60) return `Overdue by ${mins}m`;
    const hrs = differenceInHours(now, due);
    if (hrs < 24) return `Overdue by ${hrs}h`;
    const days = differenceInCalendarDays(now, due);
    return days === 1 ? 'Overdue by 1 day' : `Overdue by ${days} days`;
  }

  const calDays = differenceInCalendarDays(due, now);
  if (calDays === 0) {
    const mins = Math.max(1, differenceInMinutes(due, now));
    if (mins < 60) return `Due in ${mins}m`;
    const hrs = differenceInHours(due, now);
    return `Due today at ${format(due, 'h:mm a')} (${hrs}h)`;
  }
  if (calDays === 1) return `Due tomorrow at ${format(due, 'h:mm a')}`;
  if (calDays <= 7) return `Due in ${calDays} days`;
  return `Due ${format(due, 'MMM d, h:mm a')}`;
}

/**
 * Short due label for notification body, e.g. "Due tomorrow" or "Due today".
 */
export function formatNotificationDuePhrase(dueAtIso: string, fireAt: Date): string {
  const due = new Date(dueAtIso);
  const calDays = differenceInCalendarDays(due, fireAt);
  if (calDays <= 0) return `Due today at ${format(due, 'h:mm a')}`;
  if (calDays === 1) return 'Due tomorrow';
  return `Due in ${calDays} days`;
}

export function getDoneStatusLabel(type: DeadlineItem['type']): string {
  if (type === 'assignment') return 'Submitted';
  if (type === 'presentation') return 'Presented';
  return 'Done';
}
