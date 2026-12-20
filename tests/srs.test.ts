import { describe, expect, it } from 'vitest';
import {
  DAY_MS,
  DEFAULT_EASE,
  MAX_INTERVAL_DAYS,
  MIN_EASE,
  MINUTE_MS,
  RELEARN_MINUTES,
  createInitialCardState,
  formatIntervalAr,
  isLeech,
  previewAllGrades,
  scheduleReview,
} from '@/core/srs/engine';
import { exportCardsToCsv, parseCardsCsv } from '@/core/srs/csv';
import type { Card, CardState } from '@/core/schemas/content';

const T0 = 1_700_000_000_000;

describe('SRS Engine (pure, injectable clock)', () => {
  it('applies exact first-scheduling intervals: Again 10m, Hard 1d, Good 3d, Easy 7d', () => {
    const initial = createInitialCardState('c1', 'd1', T0);

    const again = scheduleReview(initial, 'again', T0);
    expect(again.due).toBe(T0 + RELEARN_MINUTES * MINUTE_MS);
    expect(again.state).toBe('relearning');
    expect(again.lapses).toBe(1);

    const hard = scheduleReview(initial, 'hard', T0);
    expect(hard.intervalDays).toBe(1);
    expect(hard.due).toBe(T0 + 1 * DAY_MS);
    expect(hard.state).toBe('review');

    const good = scheduleReview(initial, 'good', T0);
    expect(good.intervalDays).toBe(3);
    expect(good.due).toBe(T0 + 3 * DAY_MS);

    const easy = scheduleReview(initial, 'easy', T0);
    expect(easy.intervalDays).toBe(7);
    expect(easy.due).toBe(T0 + 7 * DAY_MS);
  });

  it('computes subsequent reviews with ease starting at 2.5', () => {
    const initial = createInitialCardState('c1', 'd1', T0);
    const afterFirstGood = scheduleReview(initial, 'good', T0); // interval=3, ease=2.5
    expect(afterFirstGood.ease).toBe(DEFAULT_EASE);

    const t1 = T0 + 3 * DAY_MS;
    const secondGood = scheduleReview(afterFirstGood, 'good', t1);
    expect(secondGood.intervalDays).toBe(Math.round(3 * 2.5)); // 8
    expect(secondGood.ease).toBe(2.5);

    const secondHard = scheduleReview(afterFirstGood, 'hard', t1);
    expect(secondHard.intervalDays).toBe(Math.round(3 * 1.2)); // 4
    expect(secondHard.ease).toBe(2.35);

    const secondEasy = scheduleReview(afterFirstGood, 'easy', t1);
    expect(secondEasy.intervalDays).toBe(Math.round(3 * 2.5 * 1.3)); // 10
    expect(secondEasy.ease).toBe(2.65);

    const secondAgain = scheduleReview(afterFirstGood, 'again', t1);
    expect(secondAgain.lapses).toBe(1);
    expect(secondAgain.ease).toBe(2.3);
    expect(secondAgain.state).toBe('relearning');
    expect(secondAgain.due).toBe(t1 + 10 * MINUTE_MS);
  });

  it('caps intervals at 365 days and floors ease at 1.3', () => {
    const high = {
      ...createInitialCardState('c1', 'd1', T0),
      state: 'review' as const,
      reps: 10,
      intervalDays: 250,
      ease: 2.5,
    };
    const next = scheduleReview(high, 'easy', T0);
    expect(next.intervalDays).toBe(MAX_INTERVAL_DAYS);

    let state: CardState = {
      ...createInitialCardState('c2', 'd1', T0),
      state: 'review' as const,
      reps: 2,
      intervalDays: 5,
      ease: 1.4,
    };
    state = scheduleReview(state, 'again', T0);
    expect(state.ease).toBe(MIN_EASE);
  });

  it('flags cards as leeches when lapses >= 4', () => {
    let state = createInitialCardState('c-leech', 'd1', T0);
    for (let i = 0; i < 3; i += 1) {
      state = scheduleReview(state, 'again', T0 + i * MINUTE_MS);
    }
    expect(isLeech(state)).toBe(false);
    state = scheduleReview(state, 'again', T0 + 4 * MINUTE_MS);
    expect(isLeech(state)).toBe(true);
  });

  it('provides Arabic previews for all four grades', () => {
    const state = createInitialCardState('c1', 'd1', T0);
    const previews = previewAllGrades(state, T0);
    expect(previews.again.labelAr).toBe('10 دقيقة');
    expect(previews.hard.labelAr).toBe('1 يوم');
    expect(previews.good.labelAr).toBe('3 أيام');
    expect(previews.easy.labelAr).toBe('7 أيام');
    expect(formatIntervalAr(previews.good.nextState, T0)).toBe('3 أيام');
  });
});

describe('Flashcards CSV/TSV Import & Export', () => {
  it('parses comma and tab separated rows and strips HTML tags', () => {
    const csv = [
      'front,back,tags',
      '"What is <b>CMRR</b>?","Common-Mode Rejection Ratio","electronics ecg"',
      'SpO2\tنسبة تشبع الأكسجين\ticu pulse',
    ].join('\n');

    const parsed = parseCardsCsv(csv);
    expect(parsed).toHaveLength(2);
    expect(parsed[0]?.front).toBe('What is CMRR?');
    expect(parsed[0]?.tags).toEqual(['electronics', 'ecg']);
    expect(parsed[1]?.back).toBe('نسبة تشبع الأكسجين');
  });

  it('exports basic cards back to valid CSV', () => {
    const cards: Card[] = [
      {
        id: 'c1',
        version: 1,
        reviewStatus: 'ai-draft',
        sources: [{ title: 'Own', license: 'OWN' }],
        tags: ['ecg', 'icu'],
        kind: 'basic',
        front: 'وحدة التردد',
        back: 'الهيرتز (Hz)',
      },
    ];
    const out = exportCardsToCsv(cards);
    expect(out).toContain('front,back,tags');
    expect(out).toContain('وحدة التردد,الهيرتز (Hz),ecg icu');
  });
});
