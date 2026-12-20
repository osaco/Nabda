import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Layers,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import bankJson from '../../../content/questions/biomedical-bank.json';
import bookBankJson from '../../../content/questions/biomedical-device-technology.json';
import { db, type TopicAccuracy } from '@/core/db';
import { ar } from '@/core/i18n/ar';
import { useLocaleStore } from '@/core/i18n/locale';
import type { Question } from '@/core/schemas/content';
import { Badge } from '@/ui/Badge';
import { BdiLtr } from '@/ui/BdiLtr';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';

const BUILTIN_QUESTIONS = [...(bankJson as Question[]), ...(bookBankJson as Question[])];
const MISSED_DECK_ID = 'deck-missed-questions';

async function pushQuestionToSrs(q: Question, locale: 'ar' | 'en'): Promise<void> {
  const now = Date.now();
  const stem = locale === 'en' ? q.stemEn ?? q.stem : q.stem;
  const explanation = locale === 'en' ? q.explanationEn ?? q.explanation : q.explanation;
  await db.transaction('rw', [db.decks, db.cards], async () => {
    const exists = await db.decks.get(MISSED_DECK_ID);
    if (!exists) {
      await db.decks.put({
        id: MISSED_DECK_ID,
        titleAr: locale === 'en' ? 'Missed question bank items' : 'أسئلة بنك الأسئلة الخاطئة',
        descriptionAr:
          locale === 'en'
            ? 'Questions answered incorrectly and added to spaced repetition.'
            : 'أسئلة أخطأت فيها وأُضيفت تلقائياً لنظام التكرار المتباعد.',
        source: 'user',
        updatedAt: now,
      });
    }
    const cardId = `missed-q-${q.id}`;
    await db.cards.put({
      id: cardId,
      deckId: MISSED_DECK_ID,
      card: {
        id: cardId,
        version: 1,
        reviewStatus: q.reviewStatus,
        sources: q.sources,
        tags: q.topicTags,
        kind: 'basic',
        front: stem,
        back: `${String(q.answer)}${q.unit ? ` ${q.unit}` : ''}\n${explanation}`,
      },
    });
  });
}

async function recordTopicResult(tags: string[], correct: boolean): Promise<void> {
  const now = Date.now();
  await db.transaction('rw', [db.topicAccuracy], async () => {
    for (const tag of tags) {
      const prev = await db.topicAccuracy.get(tag);
      await db.topicAccuracy.put({
        topicTag: tag,
        correct: (prev?.correct ?? 0) + (correct ? 1 : 0),
        attempts: (prev?.attempts ?? 0) + 1,
        updatedAt: now,
      });
    }
  });
}

export function QuestionBankPage() {
  const locale = useLocaleStore((state) => state.locale);
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTopic = searchParams.get('topic') ?? 'all';

  const [selectedTopic, setSelectedTopic] = useState(initialTopic);
  const [mode, setMode] = useState<'practice' | 'exam'>('practice');
  const [index, setIndex] = useState(0);
  const [numericInput, setNumericInput] = useState('');
  const [oralRevealed, setOralRevealed] = useState(false);
  const [answered, setAnswered] = useState<{ correct: boolean; picked?: string | number | boolean } | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [weakTopics, setWeakTopics] = useState<TopicAccuracy[]>([]);
  const [pushedIds, setPushedIds] = useState<Set<string>>(new Set());

  const loadWeakTopics = useCallback(async () => {
    const rows = await db.topicAccuracy.toArray();
    setWeakTopics(
      rows
        .filter((r) => r.attempts > 0 && r.correct / r.attempts < 0.7)
        .sort((a, b) => a.correct / a.attempts - b.correct / b.attempts),
    );
  }, []);

  useEffect(() => {
    void loadWeakTopics();
  }, [loadWeakTopics]);

  useEffect(() => {
    if (mode !== 'exam' || finished) return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [mode, finished]);

  const localizedQuestions = useMemo(
    () => (locale === 'en' ? BUILTIN_QUESTIONS.filter((q) => q.stemEn) : BUILTIN_QUESTIONS),
    [locale],
  );

  const allTopics = useMemo(() => {
    const set = new Set<string>();
    for (const q of localizedQuestions) {
      q.topicTags.forEach((t) => set.add(t));
    }
    return Array.from(set).sort();
  }, [localizedQuestions]);

  const questions = useMemo(() => {
    if (selectedTopic === 'all') return localizedQuestions;
    return localizedQuestions.filter((q) => q.topicTags.includes(selectedTopic));
  }, [localizedQuestions, selectedTopic]);

  const visibleWeakTopics = useMemo(
    () => weakTopics.filter((topic) => allTopics.includes(topic.topicTag)),
    [allTopics, weakTopics],
  );

  const current = questions[index];

  const resetSession = (nextMode: 'practice' | 'exam', topic = selectedTopic) => {
    setMode(nextMode);
    setSelectedTopic(topic);
    if (topic === 'all') setSearchParams({});
    else setSearchParams({ topic });
    setIndex(0);
    setNumericInput('');
    setOralRevealed(false);
    setAnswered(null);
    setScore(0);
    setFinished(false);
    setSecondsLeft(300);
  };

  useEffect(() => {
    if (selectedTopic !== 'all' && !allTopics.includes(selectedTopic)) {
      setSelectedTopic('all');
      setSearchParams({});
      setIndex(0);
      setNumericInput('');
      setOralRevealed(false);
      setAnswered(null);
      setScore(0);
      setFinished(false);
      setSecondsLeft(300);
    }
  }, [allTopics, selectedTopic, setSearchParams]);

  const submitAnswer = async (correct: boolean, picked?: string | number | boolean) => {
    if (!current || answered) return;
    setAnswered({ correct, picked });
    if (correct) setScore((s) => s + 1);
    await recordTopicResult(current.topicTags, correct);
    await loadWeakTopics();
  };

  const handleNext = () => {
    if (index + 1 >= questions.length) {
      setFinished(true);
    } else {
      setIndex((i) => i + 1);
      setNumericInput('');
      setOralRevealed(false);
      setAnswered(null);
    }
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-xl font-bold text-ink">{ar.questionbank.title}</h1>
        <p className="text-sm text-ink-muted">{ar.questionbank.description}</p>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant={mode === 'practice' ? 'primary' : 'secondary'}
          onClick={() => resetSession('practice')}
        >
          {ar.questionbank.practice}
        </Button>
        <Button
          variant={mode === 'exam' ? 'primary' : 'secondary'}
          onClick={() => resetSession('exam')}
        >
          <Clock className="h-4 w-4" aria-hidden="true" />
          <span>{ar.questionbank.exam}</span>
        </Button>
        {mode === 'exam' && !finished && (
          <Badge variant="alarm">
            <BdiLtr>
              {mm}:{ss}
            </BdiLtr>
          </Badge>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => resetSession(mode, 'all')}
          className={`min-h-touch shrink-0 rounded-xl border px-3 text-xs font-bold ${
            selectedTopic === 'all'
              ? 'border-pulse bg-pulse-soft text-pulse-strong'
              : 'border-border bg-surface-elevated text-ink-muted'
          }`}
        >
          {ar.questionbank.all} ({localizedQuestions.length})
        </button>
        {allTopics.map((topic) => (
          <button
            key={topic}
            type="button"
            onClick={() => resetSession(mode, topic)}
            className={`min-h-touch shrink-0 rounded-xl border px-3 text-xs font-bold ${
              selectedTopic === topic
                ? 'border-pulse bg-pulse-soft text-pulse-strong'
                : 'border-border bg-surface-elevated text-ink-muted'
            }`}
          >
            <BdiLtr>#{topic}</BdiLtr>
          </button>
        ))}
      </div>

      {visibleWeakTopics.length > 0 && (
        <Card className="border-alarm-medium/40 bg-alarm-medium/5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-alarm-medium">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            <span>{ar.questionbank.weakTopics}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {visibleWeakTopics.map((wt) => {
              const pct = Math.round((wt.correct / wt.attempts) * 100);
              return (
                <button
                  key={wt.topicTag}
                  type="button"
                  onClick={() => resetSession('practice', wt.topicTag)}
                  className="min-h-touch rounded-lg border border-alarm-medium/40 bg-surface px-2.5 text-xs text-ink"
                >
                  <BdiLtr>
                    #{wt.topicTag} ({pct}%)
                  </BdiLtr>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {finished || !current ? (
        <Card className="space-y-4 py-8 text-center">
          <h2 className="text-lg font-bold text-ink">{ar.questionbank.sessionDone}</h2>
          <p className="text-3xl font-bold text-pulse">
            {score} / {questions.length}
          </p>
          <Button onClick={() => resetSession(mode)} className="mx-auto">
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{ar.questionbank.retry}</span>
          </Button>
        </Card>
      ) : (
        <Card className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Badge variant="clinical">
                {ar.questionbank.question} {index + 1} / {questions.length}
              </Badge>
              <Badge variant="neutral">
                <BdiLtr>{current.type.toUpperCase()}</BdiLtr>
              </Badge>
            </div>
            {current.reviewStatus === 'ai-draft' && (
              <Badge variant="draft">{ar.legal.aiDraftBadge}</Badge>
            )}
          </div>

          <p className="text-base font-bold leading-relaxed text-ink">
            {locale === 'en' ? current.stemEn ?? current.stem : current.stem}
          </p>

          {(current.type === 'mcq' || current.type === 'hotspot') && current.options && (
            <div className={current.type === 'hotspot' ? 'grid grid-cols-2 gap-2.5' : 'space-y-2'}>
              {(locale === 'en' ? current.optionsEn ?? current.options : current.options).map((opt, idx) => {
                const isCorrectOption =
                  current.type === 'mcq' ? current.answer === idx : current.answer === opt.text;
                const isPicked =
                  answered &&
                  ((current.type === 'mcq' && answered.picked === idx) ||
                    (current.type === 'hotspot' && answered.picked === opt.text));

                let style = 'border-border bg-surface text-ink hover:border-pulse/60';
                if (answered) {
                  if (isCorrectOption) {
                    style = 'border-pulse bg-pulse-soft/50 text-ink';
                  } else if (isPicked) {
                    style = 'border-alarm-high bg-alarm-high/10 text-ink';
                  } else {
                    style = 'border-border bg-surface/60 text-ink-muted';
                  }
                }

                return (
                  <button
                    key={opt.text}
                    type="button"
                    disabled={answered !== null}
                    onClick={() =>
                      void submitAnswer(
                        isCorrectOption,
                        current.type === 'mcq' ? idx : opt.text,
                      )
                    }
                    className={`w-full min-h-touch rounded-xl border p-3 text-start text-sm ${style}`}
                  >
                    <p className="font-bold">{opt.text}</p>
                    {answered && (
                      <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                        {opt.rationale}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {current.type === 'tf' && (
            <div className="grid grid-cols-2 gap-3">
              {[
                { val: true, label: ar.questionbank.true },
                { val: false, label: ar.questionbank.false },
              ].map(({ val, label }) => (
                <Button
                  key={label}
                  variant="secondary"
                  disabled={answered !== null}
                  onClick={() => void submitAnswer(current.answer === val, val)}
                >
                  {label}
                </Button>
              ))}
            </div>
          )}

          {current.type === 'numeric' && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="any"
                  dir="ltr"
                  disabled={answered !== null}
                  value={numericInput}
                  onChange={(e) => setNumericInput(e.target.value)}
                  placeholder={ar.questionbank.enterNumber}
                  className="min-h-touch flex-1 rounded-xl border border-border bg-surface px-3 text-sm text-ink"
                />
                {current.unit && (
                  <span className="rounded-xl border border-border bg-surface-subtle px-3 py-2.5 text-xs font-bold text-clinical">
                    <BdiLtr>{current.unit}</BdiLtr>
                  </span>
                )}
              </div>
              {!answered && (
                <Button
                  className="w-full"
                  onClick={() => {
                    const num = Number(numericInput);
                    const target = Number(current.answer);
                    const tol = current.tolerance ?? 0;
                    const ok = !Number.isNaN(num) && Math.abs(num - target) <= tol;
                    void submitAnswer(ok, num);
                  }}
                >
                  {ar.questionbank.checkAnswer}
                </Button>
              )}
            </div>
          )}

          {current.type === 'oral' && (
            <div className="space-y-3">
              {!oralRevealed ? (
                <Button className="w-full" onClick={() => setOralRevealed(true)}>
                  {ar.questionbank.revealAnswer}
                </Button>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl border border-pulse/40 bg-pulse-soft/20 p-3.5 text-sm leading-relaxed text-ink">
                    {String(current.answer)}
                  </div>
                  {!answered && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <Button onClick={() => void submitAnswer(true, 'self-known')}>
                        {ar.questionbank.knewAnswer}
                      </Button>
                      <Button
                        variant="danger"
                        onClick={() => void submitAnswer(false, 'self-missed')}
                      >
                        {ar.questionbank.missedAnswer}
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {answered && (
            <div className="space-y-3 border-t border-border pt-3">
              <div
                className={`flex items-start gap-2 rounded-xl border p-3 text-xs leading-relaxed ${
                  answered.correct
                    ? 'border-pulse/40 bg-pulse-soft/40 text-ink'
                    : 'border-alarm-high/40 bg-alarm-high/10 text-ink'
                }`}
              >
                {answered.correct ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-pulse" aria-hidden="true" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-alarm-high" aria-hidden="true" />
                )}
                <div className="space-y-1">
                  <p className="font-bold">
                    {answered.correct ? ar.questionbank.correct : ar.questionbank.incorrect}
                    {current.type === 'numeric' && (
                      <>
                        {' '}
                        — {ar.questionbank.answerLabel}{' '}
                        <BdiLtr>
                          {String(current.answer)} {current.unit ?? ''}
                        </BdiLtr>
                      </>
                    )}
                  </p>
                  <p>{locale === 'en' ? current.explanationEn ?? current.explanation : current.explanation}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {!answered.correct && (
                  <Button
                    variant="secondary"
                    disabled={pushedIds.has(current.id)}
                    onClick={async () => {
                      await pushQuestionToSrs(current, locale);
                      setPushedIds((prev) => new Set(prev).add(current.id));
                    }}
                  >
                    <Layers className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {pushedIds.has(current.id)
                        ? ar.questionbank.addedMissed
                        : ar.questionbank.addMissed}
                    </span>
                  </Button>
                )}
                <Button onClick={handleNext} className="ms-auto">
                  {index + 1 === questions.length
                    ? ar.questionbank.finish
                    : ar.questionbank.nextQuestion}
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
