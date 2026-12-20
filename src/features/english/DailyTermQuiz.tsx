import { useMemo, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { ar } from '@/core/i18n/ar';
import type { Term } from '@/core/schemas/content';
import { Badge } from '@/ui/Badge';
import { BdiLtr } from '@/ui/BdiLtr';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { addTermToFlashcards } from './addTermCards';

interface QuizQuestion {
  term: Term;
  mode: 'mcq' | 'typed';
  options?: string[];
}

function buildDailyQuiz(terms: Term[]): QuizQuestion[] {
  const shuffled = [...terms].sort(() => Math.random() - 0.5).slice(0, Math.min(10, terms.length));
  return shuffled.map((term, idx) => {
    const mode: 'mcq' | 'typed' = idx < 5 ? 'mcq' : 'typed';
    if (mode === 'mcq') {
      const distractors = terms
        .filter((t) => t.id !== term.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map((t) => t.ar);
      const options = [...distractors, term.ar].sort(() => Math.random() - 0.5);
      return { term, mode, options };
    }
    return { term, mode };
  });
}

function normalizeEn(value: string): string {
  return value
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim();
}

export interface DailyTermQuizProps {
  terms: Term[];
}

export function DailyTermQuiz({ terms }: DailyTermQuizProps) {
  const [seed, setSeed] = useState(0);
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [typedInput, setTypedInput] = useState('');
  const [answered, setAnswered] = useState<{ correct: boolean; expected: string } | null>(null);
  const [score, setScore] = useState(0);
  const [missed, setMissed] = useState<Term[]>([]);
  const [addedMissed, setAddedMissed] = useState(false);

  const questions = useMemo(() => buildDailyQuiz(terms), [terms, seed]);
  const finished = started && index >= questions.length;
  const current = questions[index];

  const reset = () => {
    setSeed((s) => s + 1);
    setStarted(true);
    setIndex(0);
    setTypedInput('');
    setAnswered(null);
    setScore(0);
    setMissed([]);
    setAddedMissed(false);
  };

  if (!started) {
    return (
      <Card className="space-y-3 py-6 text-center">
        <h2 className="text-lg font-bold text-ink">{ar.english.quizStartTitle}</h2>
        <p className="mx-auto max-w-md text-sm text-ink-muted">{ar.english.quizStartBody}</p>
        <Button onClick={reset} disabled={terms.length < 4} className="mx-auto">
          {ar.english.quizStartBtn}
        </Button>
      </Card>
    );
  }

  if (finished || !current) {
    return (
      <Card className="space-y-4 py-6 text-center">
        <h2 className="text-lg font-bold text-ink">{ar.english.quizResultTitle}</h2>
        <p className="text-3xl font-bold text-pulse">
          {score} / {questions.length}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {missed.length > 0 && !addedMissed && (
            <Button
              variant="secondary"
              onClick={async () => {
                for (const t of missed) {
                  await addTermToFlashcards(t);
                }
                setAddedMissed(true);
              }}
            >
              {ar.english.quizAddMissedBtn} ({missed.length})
            </Button>
          )}
          {addedMissed && <Badge variant="pulse">{ar.english.addedToFlashcards}</Badge>}
          <Button onClick={reset}>{ar.english.quizRetryBtn}</Button>
        </div>
      </Card>
    );
  }

  const recordOutcome = (correct: boolean, expected: string) => {
    setAnswered({ correct, expected });
    if (correct) {
      setScore((s) => s + 1);
    } else {
      setMissed((prev) => [...prev, current.term]);
    }
  };

  const handleCheckTyped = () => {
    const expectedClean = normalizeEn(current.term.en);
    const userClean = normalizeEn(typedInput);
    const ok = userClean.length > 0 && (userClean === expectedClean || expectedClean.includes(userClean) && userClean.length >= 4);
    recordOutcome(ok, current.term.en);
  };

  return (
    <Card className="space-y-4 p-5">
      <div className="flex items-center justify-between">
        <Badge variant="clinical">
          {ar.english.quizQuestionCounter} {index + 1} / {questions.length}
        </Badge>
        <Badge variant="neutral">{current.mode === 'mcq' ? 'MCQ' : 'كتابة'}</Badge>
      </div>

      {current.mode === 'mcq' ? (
        <div className="space-y-3">
          <p className="text-lg font-bold text-ink">
            <BdiLtr>{current.term.en}</BdiLtr>
          </p>
          <p className="text-xs text-ink-muted">
            <BdiLtr>{current.term.exampleEn}</BdiLtr>
          </p>
          <div className="grid gap-2">
            {current.options?.map((opt) => (
              <Button
                key={opt}
                variant="secondary"
                disabled={answered !== null}
                className="justify-start text-start"
                onClick={() => recordOutcome(opt === current.term.ar, current.term.ar)}
              >
                {opt}
              </Button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-lg font-bold text-ink">{current.term.ar}</p>
          <p className="text-sm text-ink-muted">{current.term.definitionAr}</p>
          <input
            type="text"
            dir="ltr"
            value={typedInput}
            disabled={answered !== null}
            onChange={(e) => setTypedInput(e.target.value)}
            placeholder={ar.english.quizTypePlaceholder}
            className="min-h-touch w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink"
          />
          {!answered && (
            <Button onClick={handleCheckTyped} className="w-full">
              {ar.english.quizCheckBtn}
            </Button>
          )}
        </div>
      )}

      {answered && (
        <div
          className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${
            answered.correct
              ? 'border-pulse/40 bg-pulse-soft/50 text-pulse-strong'
              : 'border-alarm-high/40 bg-alarm-high/10 text-alarm-high'
          }`}
        >
          {answered.correct ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <div>
            {answered.correct ? (
              <span>{ar.english.quizCorrect}</span>
            ) : (
              <span>
                {ar.english.quizWrong} <BdiLtr className="font-bold">{answered.expected}</BdiLtr>
              </span>
            )}
          </div>
        </div>
      )}

      {answered && (
        <Button
          className="w-full"
          onClick={() => {
            setIndex((i) => i + 1);
            setTypedInput('');
            setAnswered(null);
          }}
        >
          {index + 1 === questions.length ? ar.english.quizFinishBtn : ar.english.quizNextBtn}
        </Button>
      )}
    </Card>
  );
}
