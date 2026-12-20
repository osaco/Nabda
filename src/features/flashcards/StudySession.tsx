import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { db, recordStudyActivity, type StoredCard } from '@/core/db';
import { ar } from '@/core/i18n/ar';
import type { CardState } from '@/core/schemas/content';
import {
  createInitialCardState,
  isLeech,
  previewAllGrades,
  scheduleReview,
  type ReviewGrade,
} from '@/core/srs/engine';
import { Badge } from '@/ui/Badge';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { OcclusionViewer } from './OcclusionViewer';

export interface StudyItem {
  storedCard: StoredCard;
  state: CardState;
}

export interface StudySessionProps {
  deckTitle: string;
  initialQueue: StudyItem[];
  onExit: () => void;
}

function renderClozeFront(text: string): string {
  return text.replace(/\{\{c\d+::(.*?)\}\}/g, ' [ ... ] ');
}

function renderClozeBack(text: string): string {
  return text.replace(/\{\{c\d+::(.*?)\}\}/g, '$1');
}

export function StudySession({ deckTitle, initialQueue, onExit }: StudySessionProps) {
  const [queue, setQueue] = useState<StudyItem[]>(initialQueue);
  const [revealed, setRevealed] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);

  const current = queue[0];

  const handleGrade = useCallback(
    async (grade: ReviewGrade) => {
      if (!current) return;
      const now = Date.now();
      const wasNew = current.state.state === 'new';
      const nextState = scheduleReview(current.state, grade, now);

      await db.cardStates.put(nextState);
      await recordStudyActivity(wasNew, db, now);

      setReviewedCount((c) => c + 1);
      setRevealed(false);

      setQueue((prev) => {
        const rest = prev.slice(1);
        // Re-queue 'again' cards within the same session for active relearning
        if (grade === 'again') {
          return [...rest, { storedCard: current.storedCard, state: nextState }];
        }
        return rest;
      });
    },
    [current],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!current) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'Space' && !revealed) {
        e.preventDefault();
        setRevealed(true);
      } else if (revealed) {
        if (e.key === '1') void handleGrade('again');
        else if (e.key === '2') void handleGrade('hard');
        else if (e.key === '3') void handleGrade('good');
        else if (e.key === '4') void handleGrade('easy');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [current, revealed, handleGrade]);

  if (!current) {
    return (
      <Card className="space-y-4 py-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-pulse" aria-hidden="true" />
        <h2 className="text-lg font-bold text-ink">{ar.flashcards.sessionDoneTitle}</h2>
        <p className="text-sm text-ink-muted">
          {ar.flashcards.sessionDoneBody} ({reviewedCount})
        </p>
        <Button onClick={onExit} className="mx-auto">
          {ar.flashcards.backToDecks}
        </Button>
      </Card>
    );
  }

  const card = current.storedCard.card;
  const now = Date.now();
  const previews = previewAllGrades(
    current.state ?? createInitialCardState(card.id, current.storedCard.deckId, now),
    now,
  );

  const gradeButtons: {
    grade: ReviewGrade;
    label: string;
    keyNum: string;
    colorClass: string;
  }[] = [
    {
      grade: 'again',
      label: ar.flashcards.gradeAgain,
      keyNum: '1',
      colorClass: 'border-alarm-high/50 bg-alarm-high/15 text-alarm-high',
    },
    {
      grade: 'hard',
      label: ar.flashcards.gradeHard,
      keyNum: '2',
      colorClass: 'border-alarm-medium/50 bg-alarm-medium/15 text-alarm-medium',
    },
    {
      grade: 'good',
      label: ar.flashcards.gradeGood,
      keyNum: '3',
      colorClass: 'border-pulse/50 bg-pulse-soft text-pulse-strong',
    },
    {
      grade: 'easy',
      label: ar.flashcards.gradeEasy,
      keyNum: '4',
      colorClass: 'border-clinical/50 bg-clinical/15 text-clinical',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex min-h-touch items-center gap-1.5 rounded-xl px-2 text-sm font-medium text-ink-muted hover:text-ink"
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          <span>{deckTitle}</span>
        </button>
        <Badge variant="neutral">
          {queue.length} {ar.flashcards.dueBadge}
        </Badge>
      </div>

      <Card className="min-h-[240px] space-y-4 p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          {card.reviewStatus === 'ai-draft' && (
            <Badge variant="draft">{ar.legal.aiDraftBadge}</Badge>
          )}
          {isLeech(current.state) && (
            <Badge variant="alarm">{ar.flashcards.leechesDeckTitle}</Badge>
          )}
          {card.tags.map((tag) => (
            <Badge key={tag} variant="neutral">
              #{tag}
            </Badge>
          ))}
        </div>

        {card.kind === 'basic' && (
          <div className="space-y-4">
            <p className="text-lg font-bold leading-relaxed text-ink">{card.front}</p>
            {revealed && (
              <div className="border-t border-border pt-4">
                <p className="text-base leading-relaxed text-pulse-strong">{card.back}</p>
              </div>
            )}
          </div>
        )}

        {card.kind === 'cloze' && (
          <div className="space-y-4">
            <p className="text-lg font-bold leading-relaxed text-ink">
              {revealed ? renderClozeBack(card.text) : renderClozeFront(card.text)}
            </p>
          </div>
        )}

        {card.kind === 'occlusion' && (
          <OcclusionViewer imageId={card.imageId} masks={card.masks} revealed={revealed} />
        )}
      </Card>

      {!revealed ? (
        <Button className="w-full py-3.5 text-base" onClick={() => setRevealed(true)}>
          {ar.flashcards.revealBtn}
        </Button>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {gradeButtons.map(({ grade, label, keyNum, colorClass }) => (
            <button
              key={grade}
              type="button"
              onClick={() => void handleGrade(grade)}
              className={`flex min-h-[60px] flex-col items-center justify-center rounded-xl border px-2 py-2 font-bold ${colorClass}`}
            >
              <span className="text-sm">
                {label} <span className="text-[11px] opacity-75">({keyNum})</span>
              </span>
              <span className="text-[11px] font-normal opacity-90">
                {previews[grade].labelAr}
              </span>
            </button>
          ))}
        </div>
      )}

      <p className="hidden text-center text-xs text-ink-muted sm:block">
        {ar.flashcards.shortcutsHint}
      </p>
    </div>
  );
}
