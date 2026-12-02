import AsyncStorage from '@react-native-async-storage/async-storage';

import type { AppSettings, DeadlineItem } from '@/types/deadline';

const ITEMS_KEY = '@deadline/items_v1';
const SETTINGS_KEY = '@deadline/settings_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  reminderTime: '09:00',
};

export async function loadItems(): Promise<DeadlineItem[]> {
  try {
    const raw = await AsyncStorage.getItem(ITEMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DeadlineItem[]) : [];
  } catch {
    return [];
  }
}

export async function saveItems(items: DeadlineItem[]): Promise<void> {
  await AsyncStorage.setItem(ITEMS_KEY, JSON.stringify(items));
}

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      reminderTime:
        typeof parsed.reminderTime === 'string' && /^\d{2}:\d{2}$/.test(parsed.reminderTime)
          ? parsed.reminderTime
          : DEFAULT_SETTINGS.reminderTime,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
