import Dexie, { type Table } from 'dexie';
import type {
  Card,
  CardState,
  Course,
  Device,
  PackManifest,
  Question,
  Scenario,
  Term,
} from '@/core/schemas/content';

export interface StoredDeck {
  id: string;
  titleAr: string;
  titleEn?: string;
  descriptionAr?: string;
  source: 'builtin' | 'pack' | 'user';
  packId?: string;
  updatedAt: number;
}

export interface StoredCard {
  id: string;
  deckId: string;
  card: Card;
}

export interface StoredMedia {
  id: string;
  mimeType: string;
  dataUrl: string;
  sizeBytes: number;
  createdAt: number;
}

export interface LessonProgress {
  lessonId: string;
  courseId: string;
  completed: boolean;
  updatedAt: number;
}

export interface TopicAccuracy {
  topicTag: string;
  correct: number;
  attempts: number;
  updatedAt: number;
}

export interface InstalledPack {
  id: string;
  manifest: PackManifest;
  installedAt: number;
}

export interface StudyStats {
  key: 'singleton';
  streakDays: number;
  lastStudyDate: string | null; // YYYY-MM-DD
  dailyNewLimit: number;
  dailyReviewLimit: number;
  reviewedToday: number;
  newToday: number;
  todayDate: string | null; // YYYY-MM-DD
}

export interface StoredBook {
  id: string;
  courseId: string;
  title: string;
  fileName: string;
  file: Blob;
  sizeBytes: number;
  importedAt: number;
}

export interface BookAnnotation {
  id: string;
  bookId: string;
  pageNumber: number;
  kind: 'pen' | 'highlight' | 'note';
  points?: number[];
  text?: string;
  color: string;
  createdAt: number;
}

export class NabdaDatabase extends Dexie {
  decks!: Table<StoredDeck, string>;
  cards!: Table<StoredCard, string>;
  cardStates!: Table<CardState, string>;
  media!: Table<StoredMedia, string>;
  terms!: Table<Term, string>;
  questions!: Table<Question, string>;
  devices!: Table<Device, string>;
  scenarios!: Table<Scenario, string>;
  courses!: Table<Course, string>;
  lessonProgress!: Table<LessonProgress, string>;
  topicAccuracy!: Table<TopicAccuracy, string>;
  installedPacks!: Table<InstalledPack, string>;
  studyStats!: Table<StudyStats, string>;
  books!: Table<StoredBook, string>;
  bookAnnotations!: Table<BookAnnotation, string>;

  constructor(name = 'nabda_db') {
    super(name);
    this.version(1).stores({
      decks: 'id, source, packId, updatedAt',
      cards: 'id, deckId',
      cardStates: 'cardId, deckId, due, state, lapses',
      terms: 'id, en, ar, *tags',
      questions: 'id, type, *topicTags',
      devices: 'id, departmentId, status',
      scenarios: 'id, deviceId',
      courses: 'id',
      lessonProgress: 'lessonId, courseId, completed',
      topicAccuracy: 'topicTag',
      installedPacks: 'id, installedAt',
      studyStats: 'key',
    });
    this.version(2).stores({
      media: 'id, createdAt',
    });
    this.version(3).stores({
      books: 'id, courseId, importedAt',
      bookAnnotations: 'id, bookId, pageNumber, kind, createdAt',
    });
  }
}

export const db = new NabdaDatabase();

export function getLocalDateKey(now: number = Date.now()): string {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export async function ensureStudyStats(
  database: NabdaDatabase = db,
  now: number = Date.now(),
): Promise<StudyStats> {
  const today = getLocalDateKey(now);
  const existing = await database.studyStats.get('singleton');
  if (existing) {
    if (existing.todayDate !== today) {
      const updated: StudyStats = {
        ...existing,
        reviewedToday: 0,
        newToday: 0,
        todayDate: today,
      };
      await database.studyStats.put(updated);
      return updated;
    }
    return existing;
  }
  const initial: StudyStats = {
    key: 'singleton',
    streakDays: 0,
    lastStudyDate: null,
    dailyNewLimit: 15,
    dailyReviewLimit: 100,
    reviewedToday: 0,
    newToday: 0,
    todayDate: today,
  };
  await database.studyStats.put(initial);
  return initial;
}

export async function recordStudyActivity(
  wasNewCard: boolean,
  database: NabdaDatabase = db,
  now: number = Date.now(),
): Promise<StudyStats> {
  const stats = await ensureStudyStats(database, now);
  const today = getLocalDateKey(now);
  const yesterday = getLocalDateKey(now - 86_400_000);

  let streakDays = stats.streakDays;
  if (stats.lastStudyDate === today) {
    // Already counted today
  } else if (stats.lastStudyDate === yesterday) {
    streakDays += 1;
  } else {
    streakDays = 1;
  }

  const next: StudyStats = {
    ...stats,
    streakDays,
    lastStudyDate: today,
    todayDate: today,
    newToday: stats.newToday + (wasNewCard ? 1 : 0),
    reviewedToday: stats.reviewedToday + (wasNewCard ? 0 : 1),
  };
  await database.studyStats.put(next);
  return next;
}
