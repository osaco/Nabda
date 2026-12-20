import { describe, expect, it } from 'vitest';
import { exportProgressBackup, importProgressBackup, MAX_BACKUP_BYTES } from '@/core/backup';
import { NabdaDatabase } from '@/core/db';
import { createInitialCardState } from '@/core/srs/engine';
import rawCourseDecks from '../content/decks/course-decks.json';
import { DeckSchema } from '@/core/schemas/content';

describe('Progress Backup/Restore & Course Flashcard Decks', () => {
  it('validates all 10 ready-made course flashcard decks (80 cards total)', () => {
    expect(Array.isArray(rawCourseDecks)).toBe(true);
    expect(rawCourseDecks).toHaveLength(10);
    let totalCards = 0;
    for (const raw of rawCourseDecks) {
      const deck = DeckSchema.parse(raw);
      expect(deck.cards.length).toBeGreaterThanOrEqual(8);
      totalCards += deck.cards.length;
    }
    expect(totalCards).toBe(80);
  });

  it('exports and restores full student progress (stats, decks, cards, cardStates, lessons) cleanly', async () => {
    const db1 = new NabdaDatabase(`nabda_bak_src_${Date.now()}`);
    const db2 = new NabdaDatabase(`nabda_bak_dst_${Date.now()}`);
    const now = Date.now();

    await db1.studyStats.put({
      key: 'singleton',
      streakDays: 5,
      lastStudyDate: '2026-12-20',
      dailyNewLimit: 20,
      dailyReviewLimit: 120,
      reviewedToday: 12,
      newToday: 4,
      todayDate: '2026-12-20',
    });
    await db1.decks.put({
      id: 'deck-test-1',
      titleAr: 'مجموعة اختبار',
      source: 'user',
      updatedAt: now,
    });
    await db1.cards.put({
      id: 'card-test-1',
      deckId: 'deck-test-1',
      card: {
        id: 'card-test-1',
        version: 1,
        reviewStatus: 'ai-draft',
        sources: [{ title: 'User', license: 'OWN' }],
        tags: ['ecg'],
        kind: 'basic',
        front: 'سؤال اختبار',
        back: 'إجابة اختبار',
      },
    });
    await db1.cardStates.put(createInitialCardState('card-test-1', 'deck-test-1', now));
    await db1.lessonProgress.put({
      lessonId: 'les-pm-intro',
      courseId: 'course-devices-1',
      completed: true,
      updatedAt: now,
    });

    const backup = await exportProgressBackup(db1);
    const summary = await importProgressBackup(JSON.stringify(backup), db2);

    expect(summary.decksCount).toBe(1);
    expect(summary.cardsCount).toBe(1);
    expect(summary.cardStatesCount).toBe(1);
    expect(summary.lessonsCount).toBe(1);

    const restoredStats = await db2.studyStats.get('singleton');
    expect(restoredStats?.streakDays).toBe(5);
    expect(restoredStats?.dailyNewLimit).toBe(20);

    await db1.delete();
    await db2.delete();
  });

  it('rejects malformed JSON and oversized backup files with Arabic errors', async () => {
    const dbTest = new NabdaDatabase(`nabda_bak_err_${Date.now()}`);
    await expect(importProgressBackup('{not-json', dbTest)).rejects.toThrow('تنسيق JSON غير صالح');
    await expect(importProgressBackup(JSON.stringify({ format: 'wrong' }), dbTest)).rejects.toThrow(
      'غير متوافقة',
    );
    await expect(importProgressBackup('x'.repeat(MAX_BACKUP_BYTES + 10), dbTest)).rejects.toThrow(
      'يتجاوز الحد المسموح',
    );
    await dbTest.delete();
  });
});
