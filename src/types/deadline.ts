export type ItemType = 'assignment' | 'presentation' | 'exam' | 'other';

export type ReminderFrequency = 'daily' | 'every2days' | 'dayBefore';

export type ItemStatus = 'pending' | 'done';

export interface DeadlineItem {
  id: string;
  title: string;
  type: ItemType;
  courseCode: string;
  dueAt: string; // ISO 8601 string
  frequency: ReminderFrequency;
  status: ItemStatus;
  notificationIds: string[];
  createdAt: string; // ISO 8601 string
}

export interface AppSettings {
  reminderTime: string; // "HH:mm" 24-hour format, e.g. "09:00"
}

export const ITEM_TYPE_LABELS: Record<ItemType, string> = {
  assignment: 'Assignment',
  presentation: 'Presentation',
  exam: 'Exam',
  other: 'Other',
};

export const FREQUENCY_LABELS: Record<ReminderFrequency, string> = {
  daily: 'Every day',
  every2days: 'Every 2 days',
  dayBefore: '1 day before',
};
