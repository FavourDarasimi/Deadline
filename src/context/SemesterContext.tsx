import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';

import {
  dbDeleteClassSlot,
  dbDeleteDeck,
  dbDeleteItem,
  dbGetAllCards,
  dbGetAllClassSlots,
  dbGetAllDecks,
  dbGetAllItems,
  dbGetSettings,
  dbSaveClassSlots,
  dbSaveSettings,
  dbUpsertClassSlot,
  dbUpsertDeck,
  dbUpsertItem,
} from '@/db/database';
import type { DeadlineItem, ItemType, ReminderFrequency } from '@/types/deadline';
import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type ClassSlot,
  type Deck,
  type Flashcard,
} from '@/types/semester';
import {
  cancelItemReminders,
  ensureNotificationChannels,
  getNotificationPermissionState,
  type NotificationPermissionState,
  requestNotificationPermission,
  scheduleItemReminders,
  syncAllReminders,
} from '@/utils/notifications';
import { getAiApiKey, setAiApiKey } from '@/utils/secureStore';

export interface NewDeadlineInput {
  title: string;
  type: ItemType;
  courseCode: string;
  dueAt: string;
  frequency: ReminderFrequency;
}

interface SemesterContextValue {
  items: DeadlineItem[];
  classSlots: ClassSlot[];
  decks: Deck[];
  cards: Flashcard[];
  settings: AppSettings;
  aiApiKey: string;
  isLoading: boolean;
  permissionState: NotificationPermissionState;
  addItem: (input: NewDeadlineInput) => Promise<DeadlineItem>;
  updateItem: (id: string, patch: Partial<DeadlineItem>) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  toggleItemStatus: (id: string) => Promise<void>;
  upsertClassSlot: (slot: ClassSlot) => Promise<void>;
  saveClassSlots: (slots: ClassSlot[], replaceExisting: boolean) => Promise<void>;
  deleteClassSlot: (id: string) => Promise<void>;
  upsertDeck: (deck: Deck) => Promise<void>;
  deleteDeck: (id: string) => Promise<void>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  updateAiApiKey: (apiKey: string) => Promise<void>;
  refreshPermissionState: () => Promise<NotificationPermissionState>;
}

const SemesterContext = createContext<SemesterContextValue | null>(null);

function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function SemesterProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<DeadlineItem[]>([]);
  const [classSlots, setClassSlots] = useState<ClassSlot[]>([]);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [aiApiKey, setAiApiKeyState] = useState('');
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
        await ensureNotificationChannels();
        const [
          loadedItems,
          loadedSlots,
          loadedDecks,
          loadedCards,
          loadedSettings,
          loadedApiKey,
          perm,
        ] = await Promise.all([
          dbGetAllItems(),
          dbGetAllClassSlots(),
          dbGetAllDecks(),
          dbGetAllCards(),
          dbGetSettings(),
          getAiApiKey(),
          getNotificationPermissionState(),
        ]);

        if (!mounted) return;
        setClassSlots(loadedSlots);
        setDecks(loadedDecks);
        setCards(loadedCards);
        setSettings(loadedSettings);
        setAiApiKeyState(loadedApiKey);
        setPermissionState(perm);

        const synced = await syncAllReminders(loadedItems, loadedSettings.reminderTime);
        if (!mounted) return;
        setItems(synced);
        await Promise.all(synced.map((it) => dbUpsertItem(it)));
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
        await Promise.all(synced.map((it) => dbUpsertItem(it)));
      }
    });

    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  const addItem = useCallback(async (input: NewDeadlineInput): Promise<DeadlineItem> => {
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
    await dbUpsertItem(finalItem);
    setItems((prev) => [...prev, finalItem]);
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
    await dbUpsertItem(finalItem);
    setItems((prev) => prev.map((it) => (it.id === id ? finalItem : it)));
  }, []);

  const deleteItem = useCallback(async (id: string) => {
    const existing = itemsRef.current.find((it) => it.id === id);
    if (existing) {
      await cancelItemReminders(existing.notificationIds);
    }
    await dbDeleteItem(id);
    setItems((prev) => prev.filter((it) => it.id !== id));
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
    await dbUpsertItem(finalItem);
    setItems((prev) => prev.map((it) => (it.id === id ? finalItem : it)));
  }, []);

  const upsertClassSlot = useCallback(async (slot: ClassSlot) => {
    await dbUpsertClassSlot(slot);
    setClassSlots((prev) => {
      const exists = prev.some((s) => s.id === slot.id);
      return exists ? prev.map((s) => (s.id === slot.id ? slot : s)) : [...prev, slot];
    });
  }, []);

  const saveClassSlots = useCallback(
    async (slots: ClassSlot[], replaceExisting: boolean) => {
      await dbSaveClassSlots(slots, replaceExisting);
      setClassSlots((prev) => {
        if (replaceExisting) return slots;
        const byId = new Map(prev.map((slot) => [slot.id, slot]));
        for (const slot of slots) byId.set(slot.id, slot);
        return [...byId.values()];
      });
    },
    []
  );

  const deleteClassSlot = useCallback(async (id: string) => {
    await dbDeleteClassSlot(id);
    setClassSlots((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const upsertDeck = useCallback(async (deck: Deck) => {
    await dbUpsertDeck(deck);
    setDecks((prev) => {
      const exists = prev.some((d) => d.id === deck.id);
      return exists ? prev.map((d) => (d.id === deck.id ? deck : d)) : [deck, ...prev];
    });
  }, []);

  const deleteDeck = useCallback(async (id: string) => {
    await dbDeleteDeck(id);
    setDecks((prev) => prev.filter((d) => d.id !== id));
    setCards((prev) => prev.filter((c) => c.deckId !== id));
  }, []);

  const updateSettings = useCallback(async (patch: Partial<AppSettings>) => {
    const nextSettings = { ...settingsRef.current, ...patch };
    setSettings(nextSettings);
    await dbSaveSettings(patch);

    if (patch.reminderTime && patch.reminderTime !== settingsRef.current.reminderTime) {
      const synced = await syncAllReminders(itemsRef.current, patch.reminderTime);
      setItems(synced);
      await Promise.all(synced.map((it) => dbUpsertItem(it)));
    }
  }, []);

  const updateAiApiKey = useCallback(async (apiKey: string) => {
    const trimmed = apiKey.trim();
    setAiApiKeyState(trimmed);
    await setAiApiKey(trimmed);
  }, []);

  return (
    <SemesterContext.Provider
      value={{
        items,
        classSlots,
        decks,
        cards,
        settings,
        aiApiKey,
        isLoading,
        permissionState,
        addItem,
        updateItem,
        deleteItem,
        toggleItemStatus,
        upsertClassSlot,
        saveClassSlots,
        deleteClassSlot,
        upsertDeck,
        deleteDeck,
        updateSettings,
        updateAiApiKey,
        refreshPermissionState,
      }}>
      {children}
    </SemesterContext.Provider>
  );
}

export function useSemester() {
  const ctx = useContext(SemesterContext);
  if (!ctx) {
    throw new Error('useSemester must be used within SemesterProvider');
  }
  return ctx;
}

export function useDeadlines() {
  const {
    items,
    permissionState,
    addItem,
    updateItem,
    deleteItem,
    toggleItemStatus,
    refreshPermissionState,
  } = useSemester();
  return {
    items,
    permissionState,
    addItem,
    updateItem,
    deleteItem,
    toggleItemStatus,
    refreshPermissionState,
  };
}

export function useTimetable() {
  const { classSlots, upsertClassSlot, saveClassSlots, deleteClassSlot } = useSemester();
  return { classSlots, upsertClassSlot, saveClassSlots, deleteClassSlot };
}

export function useStudy() {
  const { decks, cards, upsertDeck, deleteDeck } = useSemester();
  return { decks, cards, upsertDeck, deleteDeck };
}

export function useSettings() {
  const { settings, aiApiKey, updateSettings, updateAiApiKey } = useSemester();
  return { settings, aiApiKey, updateSettings, updateAiApiKey };
}
