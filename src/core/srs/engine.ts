import type { CardState } from '@/core/schemas/content';

export type ReviewGrade = 'again' | 'hard' | 'good' | 'easy';

export const MINUTE_MS = 60_000;
export const DAY_MS = 86_400_000;
export const RELEARN_MINUTES = 10;
export const MAX_INTERVAL_DAYS = 365;
export const MIN_EASE = 1.3;
export const DEFAULT_EASE = 2.5;
export const LEECH_LAPSE_THRESHOLD = 4;

export function createInitialCardState(cardId: string, deckId: string, now: number): CardState {
  return {
    cardId,
    deckId,
    due: now,
    intervalDays: 0,
    ease: DEFAULT_EASE,
    reps: 0,
    lapses: 0,
    state: 'new',
    lastReview: null,
  };
}

export function isLeech(state: Pick<CardState, 'lapses'>): boolean {
  return state.lapses >= LEECH_LAPSE_THRESHOLD;
}

export function isDue(state: Pick<CardState, 'due'>, now: number): boolean {
  return state.due <= now;
}

function roundEase(value: number): number {
  return Math.max(MIN_EASE, Math.round(value * 100) / 100);
}

function clampInterval(days: number): number {
  return Math.min(MAX_INTERVAL_DAYS, Math.max(1, Math.round(days)));
}

/**
 * Pure SRS scheduling function with injectable clock (`now` in ms).
 * Spec (AGENTS.md 7.1):
 * - First scheduling (new/learning/relearning):
 *   Again -> 10 min; Hard -> 1 day; Good -> 3 days; Easy -> 7 days.
 * - Subsequent reviews (state === 'review'):
 *   Hard -> max(1, round(interval * 1.2)), ease -= 0.15
 *   Good -> round(interval * ease)
 *   Easy -> round(interval * ease * 1.3), ease += 0.15
 *   Again -> lapses++, ease = max(1.3, ease - 0.2), back to relearning (10 min)
 * - Cap interval at 365 days.
 */
export function scheduleReview(state: CardState, grade: ReviewGrade, now: number): CardState {
  const isFirstOrRelearn = state.state !== 'review' || state.reps === 0 || state.intervalDays <= 0;

  if (grade === 'again') {
    const nextEase =
      state.state === 'review' ? roundEase(state.ease - 0.2) : roundEase(state.ease);
    return {
      ...state,
      due: now + RELEARN_MINUTES * MINUTE_MS,
      intervalDays: 0,
      ease: nextEase,
      lapses: state.lapses + 1,
      state: 'relearning',
      lastReview: now,
    };
  }

  if (isFirstOrRelearn) {
    const firstIntervals: Record<Exclude<ReviewGrade, 'again'>, number> = {
      hard: 1,
      good: 3,
      easy: 7,
    };
    const intervalDays = firstIntervals[grade];
    return {
      ...state,
      due: now + intervalDays * DAY_MS,
      intervalDays,
      ease: roundEase(state.ease),
      reps: state.reps + 1,
      state: 'review',
      lastReview: now,
    };
  }

  // Subsequent review (state === 'review')
  let nextInterval: number;
  let nextEase = state.ease;

  if (grade === 'hard') {
    nextInterval = clampInterval(state.intervalDays * 1.2);
    nextEase = roundEase(state.ease - 0.15);
  } else if (grade === 'good') {
    nextInterval = clampInterval(state.intervalDays * state.ease);
  } else {
    nextInterval = clampInterval(state.intervalDays * state.ease * 1.3);
    nextEase = roundEase(state.ease + 0.15);
  }

  return {
    ...state,
    due: now + nextInterval * DAY_MS,
    intervalDays: nextInterval,
    ease: nextEase,
    reps: state.reps + 1,
    state: 'review',
    lastReview: now,
  };
}

export function formatIntervalAr(state: CardState, now: number): string {
  const deltaMs = Math.max(0, state.due - now);
  if (deltaMs < DAY_MS) {
    const mins = Math.max(1, Math.round(deltaMs / MINUTE_MS));
    return `${mins} دقيقة`;
  }
  const days = Math.max(1, Math.round(deltaMs / DAY_MS));
  if (days === 1) return '1 يوم';
  if (days === 2) return 'يومان';
  if (days <= 10) return `${days} أيام`;
  if (days < 30) return `${days} يوماً`;
  const months = Math.round(days / 30);
  if (months < 12) return `${months} شهر`;
  return '1 سنة';
}

export function previewAllGrades(
  state: CardState,
  now: number,
): Record<ReviewGrade, { nextState: CardState; labelAr: string }> {
  const grades: ReviewGrade[] = ['again', 'hard', 'good', 'easy'];
  const result = {} as Record<ReviewGrade, { nextState: CardState; labelAr: string }>;
  for (const grade of grades) {
    const nextState = scheduleReview(state, grade, now);
    result[grade] = {
      nextState,
      labelAr: formatIntervalAr(nextState, now),
    };
  }
  return result;
}
