import { describe, expect, it } from 'vitest';
import { NabdaDatabase } from '@/core/db';
import {
  exportDeckFromDb,
  exportPackToNabda,
  importPackFromNabda,
} from '@/core/pack';
import { createInitialCardState, scheduleReview } from '@/core/srs/engine';

describe('.nabda Pack Export & Import', () => {
  it('round-trips a deck with SRS progress intact after wiping IndexedDB', async () => {
    const db1 = new NabdaDatabase(`nabda_pack_src_${Date.now()}`);
    const now = 1_700_000_000_000;

    await db1.decks.put({
      id: 'deck-ecg',
      titleAr: 'أساسيات تخطيط القلب',
      source: 'user',
      updatedAt: now,
    });
    await db1.cards.put({
      id: 'card-ecg-1',
      deckId: 'deck-ecg',
      card: {
        id: 'card-ecg-1',
        version: 1,
        reviewStatus: 'ai-draft',
        sources: [{ title: 'Own', license: 'OWN' }],
        tags: ['ecg'],
        kind: 'basic',
        front: 'ما هي سرعة ورق تخطيط القلب القياسية؟',
        back: '25 mm/s',
      },
    });
    const reviewedState = scheduleReview(
      createInitialCardState('card-ecg-1', 'deck-ecg', now),
      'good',
      now,
    );
    await db1.cardStates.put(reviewedState);

    const { bytes } = await exportDeckFromDb('deck-ecg', db1);
    await db1.delete();

    // Fresh wiped database
    const db2 = new NabdaDatabase(`nabda_pack_dst_${Date.now()}`);
    const result = await importPackFromNabda(bytes, db2);

    expect(result.decksImported).toBe(1);
    expect(result.cardsImported).toBe(1);
    expect(result.statesImported).toBe(1);

    const restoredState = await db2.cardStates.get('card-ecg-1');
    expect(restoredState?.intervalDays).toBe(3);
    expect(restoredState?.reps).toBe(1);
    expect(restoredState?.due).toBe(reviewedState.due);
    await db2.delete();
  });

  it('rejects tampered archives and strips injected script tags', async () => {
    const { bytes } = await exportPackToNabda({
      id: 'xss-test',
      titleAr: 'حزمة اختبار',
      version: 1,
      decks: [
        {
          id: 'd-xss',
          version: 1,
          reviewStatus: 'ai-draft',
          sources: [{ title: 'Own', license: 'OWN' }],
          tags: [],
          titleAr: '<script>alert(1)</script>مجموعة آمنة',
          cards: [
            {
              id: 'c-xss',
              version: 1,
              reviewStatus: 'ai-draft',
              sources: [{ title: 'Own', license: 'OWN' }],
              tags: [],
              kind: 'basic',
              front: '<img src=x onerror=alert(1)>سؤال',
              back: 'جواب',
            },
          ],
        },
      ],
    });

    const dbClean = new NabdaDatabase(`nabda_xss_${Date.now()}`);
    await importPackFromNabda(bytes, dbClean);
    const deck = await dbClean.decks.get('d-xss');
    const card = await dbClean.cards.get('c-xss');
    expect(deck?.titleAr).toBe('مجموعة آمنة');
    expect(card?.card.kind === 'basic' ? card.card.front : '').toBe('سؤال');
    await dbClean.delete();

    // Corrupt bytes -> must reject
    const corrupt = new Uint8Array([1, 2, 3, 4, 5]);
    const dbErr = new NabdaDatabase(`nabda_err_${Date.now()}`);
    await expect(importPackFromNabda(corrupt, dbErr)).rejects.toThrow();
    await dbErr.delete();
  });
});
