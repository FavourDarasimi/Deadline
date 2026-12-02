import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { DeadlineItem } from '@/types/deadline';
import { computeReminderDates, formatNotificationDuePhrase } from '@/utils/reminders';

export const DEADLINES_CHANNEL_ID = 'deadlines';
export const CLASSES_CHANNEL_ID = 'classes';
export const STUDY_CHANNEL_ID = 'study';

export type NotificationPermissionState = 'granted' | 'denied' | 'undetermined';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(DEADLINES_CHANNEL_ID, {
      name: 'Deadlines',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
    });
    await Notifications.setNotificationChannelAsync(CLASSES_CHANNEL_ID, {
      name: 'Classes',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 150, 200],
    });
    await Notifications.setNotificationChannelAsync(STUDY_CHANNEL_ID, {
      name: 'Study',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 200],
    });
  } catch (error) {
    console.warn(
      'Notification channel setup failed (use a development build for full support):',
      error
    );
  }
}

export async function getNotificationPermissionState(): Promise<NotificationPermissionState> {
  if (Platform.OS === 'web') return 'denied';
  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status === 'granted') return 'granted';
    if (status === 'denied') return 'denied';
    return 'undetermined';
  } catch {
    return 'denied';
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (Platform.OS === 'web') return 'denied';
  try {
    await ensureNotificationChannels();
    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === 'granted') return 'granted';
    const requested = await Notifications.requestPermissionsAsync();
    if (requested.status === 'granted') return 'granted';
    return 'denied';
  } catch {
    return 'denied';
  }
}

export async function cancelItemReminders(notificationIds: string[]): Promise<void> {
  if (!notificationIds.length || Platform.OS === 'web') return;
  await Promise.all(
    notificationIds.map(async (id) => {
      try {
        await Notifications.cancelScheduledNotificationAsync(id);
      } catch {
        // Ignore IDs that have already fired or no longer exist
      }
    })
  );
}

export async function scheduleItemReminders(
  item: DeadlineItem,
  reminderTime: string
): Promise<string[]> {
  if (Platform.OS === 'web' || item.status === 'done') return [];

  const perm = await getNotificationPermissionState();
  if (perm !== 'granted') return [];

  await ensureNotificationChannels();

  const dates = computeReminderDates(item.dueAt, item.frequency, reminderTime);
  const scheduledIds: string[] = [];

  for (const date of dates) {
    try {
      const phrase = formatNotificationDuePhrase(item.dueAt, date);
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: `${item.courseCode} · ${item.title}`,
          body: `${item.courseCode} · ${item.title} · ${phrase}`,
          sound: true,
          data: { itemId: item.id },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date,
          channelId: Platform.OS === 'android' ? DEADLINES_CHANNEL_ID : undefined,
        },
      });
      scheduledIds.push(id);
    } catch {
      // Skip individual failed schedules without crashing
    }
  }

  return scheduledIds;
}

/**
 * On app open or settings change: cancel stale/existing reminders and top up
 * upcoming ones (up to 7 per pending item).
 */
export async function syncAllReminders(
  items: DeadlineItem[],
  reminderTime: string
): Promise<DeadlineItem[]> {
  if (Platform.OS === 'web') return items;

  const perm = await getNotificationPermissionState();

  const updated: DeadlineItem[] = [];
  for (const item of items) {
    await cancelItemReminders(item.notificationIds);
    if (item.status === 'done' || perm !== 'granted') {
      updated.push({ ...item, notificationIds: [] });
    } else {
      const ids = await scheduleItemReminders(item, reminderTime);
      updated.push({ ...item, notificationIds: ids });
    }
  }
  return updated;
}
