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
}

export class NabdaDatabase extends Dexie {
  decks!: Table<StoredDeck, string>;
  cards!: Table<StoredCard, string>;
  cardStates!: Table<CardState, string>;
  terms!: Table<Term, string>;
  questions!: Table<Question, string>;
  devices!: Table<Device, string>;
  scenarios!: Table<Scenario, string>;
  courses!: Table<Course, string>;
  lessonProgress!: Table<LessonProgress, string>;
  topicAccuracy!: Table<TopicAccuracy, string>;
  installedPacks!: Table<InstalledPack, string>;
  studyStats!: Table<StudyStats, string>;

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
  }
}

export const db = new NabdaDatabase();

export async function ensureStudyStats(database: NabdaDatabase = db): Promise<StudyStats> {
  const existing = await database.studyStats.get('singleton');
  if (existing) return existing;
  const initial: StudyStats = {
    key: 'singleton',
    streakDays: 0,
    lastStudyDate: null,
    dailyNewLimit: 15,
    dailyReviewLimit: 100,
  };
  await database.studyStats.put(initial);
  return initial;
}
