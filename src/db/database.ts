import AsyncStorage from '@react-native-async-storage/async-storage';
import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';

import type { DeadlineItem } from '@/types/deadline';
import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type ClassSlot,
  type Deck,
  type Flashcard,
  type QuizQuestion,
} from '@/types/semester';

const DB_NAME = 'semester.db';
const DATABASE_VERSION = 1;

const LEGACY_ITEMS_KEY = '@deadline/items_v1';
const LEGACY_SETTINGS_KEY = '@deadline/settings_v1';

let dbPromise: Promise<SQLiteDatabase> | null = null;

export async function getDatabase(): Promise<SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await openDatabaseAsync(DB_NAME);
      await migrateDbIfNeeded(db);
      return db;
    })();
  }
  return dbPromise;
}

async function migrateDbIfNeeded(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let currentVersion = row?.user_version ?? 0;

  if (currentVersion >= DATABASE_VERSION) {
    return;
  }

  if (currentVersion === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = 'wal';
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS items (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        type TEXT NOT NULL,
        courseCode TEXT NOT NULL,
        dueAt TEXT NOT NULL,
        frequency TEXT NOT NULL,
        status TEXT NOT NULL,
        notificationIds TEXT NOT NULL,
        createdAt TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS class_slots (
        id TEXT PRIMARY KEY NOT NULL,
        courseCode TEXT NOT NULL,
        courseName TEXT NOT NULL,
        day INTEGER NOT NULL,
        startTime TEXT NOT NULL,
        endTime TEXT NOT NULL,
        venue TEXT NOT NULL,
        cancelledDates TEXT NOT NULL,
        notificationIds TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS decks (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        courseCode TEXT NOT NULL,
        createdAt TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS cards (
        id TEXT PRIMARY KEY NOT NULL,
        deckId TEXT NOT NULL,
        front TEXT NOT NULL,
        back TEXT NOT NULL,
        ease REAL NOT NULL DEFAULT 2.5,
        intervalDays INTEGER NOT NULL DEFAULT 0,
        repetitions INTEGER NOT NULL DEFAULT 0,
        dueAt TEXT NOT NULL,
        FOREIGN KEY (deckId) REFERENCES decks(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS quiz_questions (
        id TEXT PRIMARY KEY NOT NULL,
        deckId TEXT NOT NULL,
        question TEXT NOT NULL,
        options TEXT NOT NULL,
        correctIndex INTEGER NOT NULL,
        explanation TEXT NOT NULL,
        FOREIGN KEY (deckId) REFERENCES decks(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
    `);

    await migrateLegacyAsyncStorage(db);
    currentVersion = 1;
  }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}

async function migrateLegacyAsyncStorage(db: SQLiteDatabase): Promise<void> {
  try {
    const rawItems = await AsyncStorage.getItem(LEGACY_ITEMS_KEY);
    if (rawItems) {
      const parsed = JSON.parse(rawItems);
      if (Array.isArray(parsed)) {
        for (const item of parsed as DeadlineItem[]) {
          await db.runAsync(
            `INSERT OR IGNORE INTO items
              (id, title, type, courseCode, dueAt, frequency, status, notificationIds, createdAt)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            item.id,
            item.title,
            item.type,
            item.courseCode,
            item.dueAt,
            item.frequency,
            item.status,
            JSON.stringify(item.notificationIds ?? []),
            item.createdAt
          );
        }
      }
      await AsyncStorage.removeItem(LEGACY_ITEMS_KEY);
    }

    const rawSettings = await AsyncStorage.getItem(LEGACY_SETTINGS_KEY);
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings) as { reminderTime?: string };
      if (typeof parsed?.reminderTime === 'string') {
        await db.runAsync(
          'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
          'reminderTime',
          parsed.reminderTime
        );
      }
      await AsyncStorage.removeItem(LEGACY_SETTINGS_KEY);
    }
  } catch (error) {
    console.warn('Legacy AsyncStorage migration warning:', error);
  }
}

// --- Items (Deadlines) ---

interface ItemRow {
  id: string;
  title: string;
  type: DeadlineItem['type'];
  courseCode: string;
  dueAt: string;
  frequency: DeadlineItem['frequency'];
  status: DeadlineItem['status'];
  notificationIds: string;
  createdAt: string;
}

export async function dbGetAllItems(): Promise<DeadlineItem[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<ItemRow>('SELECT * FROM items');
  return rows.map((r) => ({
    ...r,
    notificationIds: safeJsonParse<string[]>(r.notificationIds, []),
  }));
}

export async function dbUpsertItem(item: DeadlineItem): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT OR REPLACE INTO items
      (id, title, type, courseCode, dueAt, frequency, status, notificationIds, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    item.id,
    item.title,
    item.type,
    item.courseCode,
    item.dueAt,
    item.frequency,
    item.status,
    JSON.stringify(item.notificationIds),
    item.createdAt
  );
}

export async function dbDeleteItem(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM items WHERE id = ?', id);
}

// --- Class Slots (Timetable) ---

interface ClassSlotRow {
  id: string;
  courseCode: string;
  courseName: string;
  day: number;
  startTime: string;
  endTime: string;
  venue: string;
  cancelledDates: string;
  notificationIds: string;
}

export async function dbGetAllClassSlots(): Promise<ClassSlot[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<ClassSlotRow>(
    'SELECT * FROM class_slots ORDER BY day ASC, startTime ASC'
  );
  return rows.map((r) => ({
    ...r,
    cancelledDates: safeJsonParse<string[]>(r.cancelledDates, []),
    notificationIds: safeJsonParse<string[]>(r.notificationIds, []),
  }));
}

export async function dbUpsertClassSlot(slot: ClassSlot): Promise<void> {
  const db = await getDatabase();
  await upsertClassSlotWithDatabase(db, slot);
}

export async function dbSaveClassSlots(
  slots: ClassSlot[],
  replaceExisting: boolean
): Promise<void> {
  const db = await getDatabase();
  const save = async (database: Pick<SQLiteDatabase, 'runAsync'>) => {
    if (replaceExisting) {
      await database.runAsync('DELETE FROM class_slots');
    }
    for (const slot of slots) {
      await upsertClassSlotWithDatabase(database, slot);
    }
  };

  if (Platform.OS === 'web') {
    await db.withTransactionAsync(() => save(db));
  } else {
    await db.withExclusiveTransactionAsync((transaction) => save(transaction));
  }
}

async function upsertClassSlotWithDatabase(
  database: Pick<SQLiteDatabase, 'runAsync'>,
  slot: ClassSlot
): Promise<void> {
  await database.runAsync(
    `INSERT OR REPLACE INTO class_slots
      (id, courseCode, courseName, day, startTime, endTime, venue, cancelledDates, notificationIds)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    slot.id,
    slot.courseCode,
    slot.courseName,
    slot.day,
    slot.startTime,
    slot.endTime,
    slot.venue,
    JSON.stringify(slot.cancelledDates),
    JSON.stringify(slot.notificationIds)
  );
}

export async function dbDeleteClassSlot(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM class_slots WHERE id = ?', id);
}

// --- Study (Decks, Cards, Quiz Questions) ---

export async function dbGetAllDecks(): Promise<Deck[]> {
  const db = await getDatabase();
  return db.getAllAsync<Deck>('SELECT * FROM decks ORDER BY createdAt DESC');
}

export async function dbUpsertDeck(deck: Deck): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'INSERT OR REPLACE INTO decks (id, name, courseCode, createdAt) VALUES (?, ?, ?, ?)',
    deck.id,
    deck.name,
    deck.courseCode,
    deck.createdAt
  );
}

export async function dbDeleteDeck(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM decks WHERE id = ?', id);
}

export async function dbGetCardsByDeck(deckId: string): Promise<Flashcard[]> {
  const db = await getDatabase();
  return db.getAllAsync<Flashcard>(
    'SELECT * FROM cards WHERE deckId = ? ORDER BY dueAt ASC',
    deckId
  );
}

export async function dbGetAllCards(): Promise<Flashcard[]> {
  const db = await getDatabase();
  return db.getAllAsync<Flashcard>('SELECT * FROM cards ORDER BY dueAt ASC');
}

export async function dbUpsertCard(card: Flashcard): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT OR REPLACE INTO cards
      (id, deckId, front, back, ease, intervalDays, repetitions, dueAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    card.id,
    card.deckId,
    card.front,
    card.back,
    card.ease,
    card.intervalDays,
    card.repetitions,
    card.dueAt
  );
}

export async function dbDeleteCard(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM cards WHERE id = ?', id);
}

interface QuizQuestionRow {
  id: string;
  deckId: string;
  question: string;
  options: string;
  correctIndex: number;
  explanation: string;
}

export async function dbGetQuizQuestionsByDeck(deckId: string): Promise<QuizQuestion[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<QuizQuestionRow>(
    'SELECT * FROM quiz_questions WHERE deckId = ?',
    deckId
  );
  return rows.map((r) => ({
    ...r,
    options: safeJsonParse<string[]>(r.options, []),
  }));
}

export async function dbUpsertQuizQuestion(q: QuizQuestion): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT OR REPLACE INTO quiz_questions
      (id, deckId, question, options, correctIndex, explanation)
     VALUES (?, ?, ?, ?, ?, ?)`,
    q.id,
    q.deckId,
    q.question,
    JSON.stringify(q.options),
    q.correctIndex,
    q.explanation
  );
}

// --- Settings ---

export async function dbGetSettings(): Promise<AppSettings> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    'SELECT key, value FROM settings'
  );
  const map = new Map(rows.map((r) => [r.key, r.value]));

  const lead = Number(map.get('classLeadMinutes'));

  return {
    reminderTime: map.get('reminderTime') ?? DEFAULT_SETTINGS.reminderTime,
    classLeadMinutes:
      Number.isFinite(lead) && lead >= 0 ? lead : DEFAULT_SETTINGS.classLeadMinutes,
    studyReminderTime:
      map.get('studyReminderTime') ?? DEFAULT_SETTINGS.studyReminderTime,
    aiBaseUrl: map.get('aiBaseUrl') ?? DEFAULT_SETTINGS.aiBaseUrl,
    aiModel: map.get('aiModel') ?? DEFAULT_SETTINGS.aiModel,
    aiVisionModel: map.get('aiVisionModel') ?? DEFAULT_SETTINGS.aiVisionModel,
    aiNoticeDismissed: map.get('aiNoticeDismissed') === 'true',
  };
}

export async function dbSaveSettings(patch: Partial<AppSettings>): Promise<void> {
  const db = await getDatabase();
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    await db.runAsync(
      'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
      key,
      String(value)
    );
  }
}

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
