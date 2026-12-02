import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import type { AppSettings, DeadlineItem, ItemType, ReminderFrequency } from '@/types/deadline';
import {
  cancelItemReminders,
  ensureNotificationChannel,
  getNotificationPermissionState,
  type NotificationPermissionState,
  requestNotificationPermission,
  scheduleItemReminders,
  syncAllReminders,
} from '@/utils/notifications';
import {
  DEFAULT_SETTINGS,
  loadItems,
  loadSettings,
  saveItems,
  saveSettings,
} from '@/utils/storage';

export interface NewDeadlineInput {
  title: string;
  type: ItemType;
  courseCode: string;
  dueAt: string;
  frequency: ReminderFrequency;
}

interface DeadlinesContextValue {
  items: DeadlineItem[];
  settings: AppSettings;
  isLoading: boolean;
  permissionState: NotificationPermissionState;
  addItem: (input: NewDeadlineInput) => Promise<DeadlineItem>;
  updateItem: (id: string, patch: Partial<DeadlineItem>) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  toggleItemStatus: (id: string) => Promise<void>;
  updateReminderTime: (reminderTime: string) => Promise<void>;
  refreshPermissionState: () => Promise<NotificationPermissionState>;
}

const DeadlinesContext = createContext<DeadlinesContextValue | null>(null);

function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function DeadlinesProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<DeadlineItem[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [permissionState, setPermissionState] =
    useState<NotificationPermissionState>('undetermined');

  const itemsRef = useRef<DeadlineItem[]>(items);
  itemsRef.current = items;
  const settingsRef = useRef<AppSettings>(settings);
  settingsRef.current = settings;

  const refreshPermissionState = useCallback(async () => {
    const state = await getNotificationPermissionState();
    setPermissionState(state);
    return state;
  }, []);

  useEffect(() => {
    let mounted = true;

    async function init() {
      try {
        await ensureNotificationChannel();
        const [loadedItems, loadedSettings, perm] = await Promise.all([
          loadItems(),
          loadSettings(),
          getNotificationPermissionState(),
        ]);

        if (!mounted) return;
        setSettings(loadedSettings);
        setPermissionState(perm);

        const synced = await syncAllReminders(loadedItems, loadedSettings.reminderTime);
        if (!mounted) return;
        setItems(synced);
        await saveItems(synced);
      } catch (error) {
        console.warn('Initialization warning:', error);
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    init();

    const sub = AppState.addEventListener('change', async (nextState) => {
      if (nextState === 'active') {
        const perm = await getNotificationPermissionState();
        setPermissionState(perm);
        const synced = await syncAllReminders(
          itemsRef.current,
          settingsRef.current.reminderTime
        );
        setItems(synced);
        await saveItems(synced);
      }
    });

    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  const addItem = useCallback(async (input: NewDeadlineInput): Promise<DeadlineItem> => {
    // Ask for notification permission when the first item is saved (or if still undetermined)
    let currentPerm = await getNotificationPermissionState();
    if (itemsRef.current.length === 0 || currentPerm === 'undetermined') {
      currentPerm = await requestNotificationPermission();
      setPermissionState(currentPerm);
    }

    const baseItem: DeadlineItem = {
      id: generateId(),
      title: input.title.trim(),
      type: input.type,
      courseCode: input.courseCode.trim().toUpperCase(),
      dueAt: input.dueAt,
      frequency: input.frequency,
      status: 'pending',
      notificationIds: [],
      createdAt: new Date().toISOString(),
    };

    const notificationIds =
      currentPerm === 'granted'
        ? await scheduleItemReminders(baseItem, settingsRef.current.reminderTime)
        : [];

    const finalItem: DeadlineItem = { ...baseItem, notificationIds };
    const nextItems = [...itemsRef.current, finalItem];
    setItems(nextItems);
    await saveItems(nextItems);
    return finalItem;
  }, []);

  const updateItem = useCallback(async (id: string, patch: Partial<DeadlineItem>) => {
    const existing = itemsRef.current.find((it) => it.id === id);
    if (!existing) return;

    await cancelItemReminders(existing.notificationIds);

    const updatedBase: DeadlineItem = {
      ...existing,
      ...patch,
      title: (patch.title ?? existing.title).trim(),
      courseCode: (patch.courseCode ?? existing.courseCode).trim().toUpperCase(),
      notificationIds: [],
    };

    const notificationIds =
      updatedBase.status === 'pending'
        ? await scheduleItemReminders(updatedBase, settingsRef.current.reminderTime)
        : [];

    const finalItem: DeadlineItem = { ...updatedBase, notificationIds };
    const nextItems = itemsRef.current.map((it) => (it.id === id ? finalItem : it));
    setItems(nextItems);
    await saveItems(nextItems);
  }, []);

  const deleteItem = useCallback(async (id: string) => {
    const existing = itemsRef.current.find((it) => it.id === id);
    if (existing) {
      await cancelItemReminders(existing.notificationIds);
    }
    const nextItems = itemsRef.current.filter((it) => it.id !== id);
    setItems(nextItems);
    await saveItems(nextItems);
  }, []);

  const toggleItemStatus = useCallback(async (id: string) => {
    const existing = itemsRef.current.find((it) => it.id === id);
    if (!existing) return;

    const nextStatus = existing.status === 'done' ? 'pending' : 'done';
    await cancelItemReminders(existing.notificationIds);

    const updatedBase: DeadlineItem = {
      ...existing,
      status: nextStatus,
      notificationIds: [],
    };

    const notificationIds =
      nextStatus === 'pending'
        ? await scheduleItemReminders(updatedBase, settingsRef.current.reminderTime)
        : [];

    const finalItem: DeadlineItem = { ...updatedBase, notificationIds };
    const nextItems = itemsRef.current.map((it) => (it.id === id ? finalItem : it));
    setItems(nextItems);
    await saveItems(nextItems);
  }, []);

  const updateReminderTime = useCallback(async (reminderTime: string) => {
    const nextSettings: AppSettings = { reminderTime };
    setSettings(nextSettings);
    await saveSettings(nextSettings);

    const synced = await syncAllReminders(itemsRef.current, reminderTime);
    setItems(synced);
    await saveItems(synced);
  }, []);

  return (
    <DeadlinesContext.Provider
      value={{
        items,
        settings,
        isLoading,
        permissionState,
        addItem,
        updateItem,
        deleteItem,
        toggleItemStatus,
        updateReminderTime,
        refreshPermissionState,
      }}>
      {children}
    </DeadlinesContext.Provider>
  );
}

export function useDeadlines() {
  const ctx = useContext(DeadlinesContext);
  if (!ctx) {
    throw new Error('useDeadlines must be used within DeadlinesProvider');
  }
  return ctx;
}
