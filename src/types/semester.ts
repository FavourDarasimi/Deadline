export interface ClassSlot {
  id: string;
  courseCode: string;
  courseName: string;
  day: number; // Monday = 1 .. Sunday = 7
  startTime: string; // "HH:mm"
  endTime: string; // "HH:mm"
  venue: string;
  cancelledDates: string[]; // ISO date strings "YYYY-MM-DD"
  notificationIds: string[];
}

export interface Deck {
  id: string;
  name: string;
  courseCode: string;
  createdAt: string;
}

export interface Flashcard {
  id: string;
  deckId: string;
  front: string;
  back: string;
  ease: number;
  intervalDays: number;
  repetitions: number;
  dueAt: string;
}

export interface QuizQuestion {
  id: string;
  deckId: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AppSettings {
  reminderTime: string; // "09:00"
  classLeadMinutes: number; // 30
  studyReminderTime: string; // "19:00"
  aiBaseUrl: string;
  aiModel: string;
  aiVisionModel: string;
  aiNoticeDismissed: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  reminderTime: '09:00',
  classLeadMinutes: 30,
  studyReminderTime: '19:00',
  aiBaseUrl: '',
  aiModel: '',
  aiVisionModel: '',
  aiNoticeDismissed: false,
};
