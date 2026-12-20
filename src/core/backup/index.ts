import { z } from 'zod';
import {
  db,
  type LessonProgress,
  type NabdaDatabase,
  type StoredCard,
  type StoredDeck,
  type StoredMedia,
  type StudyStats,
  type TopicAccuracy,
} from '@/core/db';
import { CardSchema, CardStateSchema, type CardState } from '@/core/schemas/content';

export const MAX_BACKUP_BYTES = 5 * 1024 * 1024; // 5 MB

const StoredDeckBackupSchema = z.object({
  id: z.string().min(1).max(200),
  titleAr: z.string().min(1).max(500),
  titleEn: z.string().max(500).optional(),
  descriptionAr: z.string().max(5000).optional(),
  source: z.enum(['builtin', 'pack', 'user']),
  packId: z.string().max(200).optional(),
  updatedAt: z.number().finite(),
});

const StoredCardBackupSchema = z.object({
  id: z.string().min(1).max(200),
  deckId: z.string().min(1).max(200),
  card: CardSchema,
});

const StoredMediaBackupSchema = z.object({
  id: z.string().min(1).max(200),
  mimeType: z.enum(['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']),
  dataUrl: z.string().min(1).max(4_000_000),
  sizeBytes: z.number().int().nonnegative(),
  createdAt: z.number().finite(),
});

const StudyStatsBackupSchema = z.object({
  key: z.literal('singleton'),
  streakDays: z.number().int().nonnegative().max(10_000),
  lastStudyDate: z.string().max(20).nullable(),
  dailyNewLimit: z.number().int().min(1).max(500),
  dailyReviewLimit: z.number().int().min(1).max(2000),
  reviewedToday: z.number().int().nonnegative().max(5000),
  newToday: z.number().int().nonnegative().max(5000),
  todayDate: z.string().max(20).nullable(),
});

const LessonProgressBackupSchema = z.object({
  lessonId: z.string().min(1).max(200),
  courseId: z.string().min(1).max(200),
  completed: z.boolean(),
  updatedAt: z.number().finite(),
});

const TopicAccuracyBackupSchema = z.object({
  topicTag: z.string().min(1).max(200),
  correct: z.number().int().nonnegative(),
  attempts: z.number().int().nonnegative(),
  updatedAt: z.number().finite(),
});

export const ProgressBackupSchema = z.object({
  format: z.literal('nabda-progress-backup'),
  schemaVersion: z.literal(1),
  exportedAt: z.string().min(1).max(64),
  studyStats: StudyStatsBackupSchema.nullable(),
  decks: z.array(StoredDeckBackupSchema).max(500),
  cards: z.array(StoredCardBackupSchema).max(10_000),
  cardStates: z.array(CardStateSchema).max(10_000),
  media: z.array(StoredMediaBackupSchema).max(500).default([]),
  lessonProgress: z.array(LessonProgressBackupSchema).max(2000),
  topicAccuracy: z.array(TopicAccuracyBackupSchema).max(500),
});

export type ProgressBackup = z.infer<typeof ProgressBackupSchema>;

export interface BackupRestoreSummary {
  decksCount: number;
  cardsCount: number;
  cardStatesCount: number;
  lessonsCount: number;
  topicsCount: number;
}

export async function exportProgressBackup(database: NabdaDatabase = db): Promise<ProgressBackup> {
  const [studyStats, decks, cards, cardStates, media, lessonProgress, topicAccuracy] =
    await Promise.all([
      database.studyStats.get('singleton'),
      database.decks.toArray(),
      database.cards.toArray(),
      database.cardStates.toArray(),
      database.media.toArray(),
      database.lessonProgress.toArray(),
      database.topicAccuracy.toArray(),
    ]);

  return {
    format: 'nabda-progress-backup',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    studyStats: studyStats ?? null,
    decks,
    cards,
    cardStates,
    media: media.filter((m) =>
      ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'].includes(m.mimeType),
    ) as ProgressBackup['media'],
    lessonProgress,
    topicAccuracy,
  };
}

export async function importProgressBackup(
  rawJson: string,
  database: NabdaDatabase = db,
): Promise<BackupRestoreSummary> {
  if (rawJson.length > MAX_BACKUP_BYTES) {
    throw new Error('حجم ملف النسخ الاحتياطي يتجاوز الحد المسموح (5 MB).');
  }

  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(rawJson);
  } catch {
    throw new Error('تعذر قراءة ملف النسخ الاحتياطي (تنسيق JSON غير صالح).');
  }

  const parsed = ProgressBackupSchema.safeParse(parsedRaw);
  if (!parsed.success) {
    throw new Error('بنية ملف النسخ الاحتياطي غير متوافقة مع تطبيق نبضة.');
  }

  const backup = parsed.data;

  await database.transaction(
    'rw',
    [
      database.studyStats,
      database.decks,
      database.cards,
      database.cardStates,
      database.media,
      database.lessonProgress,
      database.topicAccuracy,
    ],
    async () => {
      if (backup.studyStats) {
        await database.studyStats.put(backup.studyStats as StudyStats);
      }
      if (backup.decks.length > 0) {
        await database.decks.bulkPut(backup.decks as StoredDeck[]);
      }
      if (backup.cards.length > 0) {
        await database.cards.bulkPut(backup.cards as StoredCard[]);
      }
      if (backup.cardStates.length > 0) {
        await database.cardStates.bulkPut(backup.cardStates as CardState[]);
      }
      if (backup.media.length > 0) {
        await database.media.bulkPut(backup.media as StoredMedia[]);
      }
      if (backup.lessonProgress.length > 0) {
        await database.lessonProgress.bulkPut(backup.lessonProgress as LessonProgress[]);
      }
      if (backup.topicAccuracy.length > 0) {
        await database.topicAccuracy.bulkPut(backup.topicAccuracy as TopicAccuracy[]);
      }
    },
  );

  return {
    decksCount: backup.decks.length,
    cardsCount: backup.cards.length,
    cardStatesCount: backup.cardStates.length,
    lessonsCount: backup.lessonProgress.length,
    topicsCount: backup.topicAccuracy.length,
  };
}

export function downloadProgressBackupFile(backup: ProgressBackup): void {
  const json = JSON.stringify(backup, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'nabda-progress-backup.json';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
