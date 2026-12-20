import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Volume2 } from 'lucide-react';
import { db } from '@/core/db';
import { ar } from '@/core/i18n/ar';
import type { Term } from '@/core/schemas/content';
import { Badge } from '@/ui/Badge';
import { BdiLtr } from '@/ui/BdiLtr';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { addTermToFlashcards } from './addTermCards';
import { DailyTermQuiz } from './DailyTermQuiz';
import { getEnglishVoice, speakEnglishTerm } from './tts';

export function EnglishPage() {
  const [terms, setTerms] = useState<Term[]>([]);
  const [mode, setMode] = useState<'glossary' | 'quiz'>('glossary');
  const [query, setQuery] = useState('');
  const [showEnContext, setShowEnContext] = useState(true);
  const [hasVoice, setHasVoice] = useState(false);
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());

  const loadTerms = useCallback(async () => {
    const rows = await db.terms.orderBy('en').toArray();
    setTerms(rows);
  }, []);

  useEffect(() => {
    void loadTerms();
    const checkVoice = () => setHasVoice(getEnglishVoice() !== null);
    checkVoice();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', checkVoice);
      return () => window.speechSynthesis.removeEventListener?.('voiceschanged', checkVoice);
    }
    return undefined;
  }, [loadTerms]);

  const handleLoadBuiltIn = async () => {
    const mod = await import('../../../content/terms/medical-english.json');
    const builtInTerms = mod.default as Term[];
    await db.terms.bulkPut(builtInTerms);
    await loadTerms();
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return terms;
    return terms.filter(
      (t) =>
        t.en.toLowerCase().includes(q) ||
        t.ar.toLowerCase().includes(q) ||
        t.definitionAr.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q)),
    );
  }, [terms, query]);

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-xl font-bold text-ink">{ar.english.title}</h1>
        <p className="text-sm text-ink-muted">{ar.english.subtitle}</p>
      </header>

      <div className="grid grid-cols-2 gap-2">
        <Button
          variant={mode === 'glossary' ? 'primary' : 'secondary'}
          onClick={() => setMode('glossary')}
        >
          {ar.english.modeGlossary} ({terms.length})
        </Button>
        <Button
          variant={mode === 'quiz' ? 'primary' : 'secondary'}
          onClick={() => setMode('quiz')}
          disabled={terms.length < 4}
        >
          {ar.english.modeQuiz}
        </Button>
      </div>

      {terms.length === 0 ? (
        <Card className="space-y-3 py-8 text-center">
          <p className="text-sm leading-relaxed text-ink-muted">{ar.english.noTermsLoaded}</p>
          <Button onClick={() => void handleLoadBuiltIn()} className="mx-auto">
            {ar.english.loadBuiltInBtn}
          </Button>
        </Card>
      ) : mode === 'quiz' ? (
        <DailyTermQuiz terms={terms} />
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search
                className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={ar.english.searchPlaceholder}
                className="min-h-touch w-full rounded-xl border border-border bg-surface-elevated pe-3 ps-9 text-sm text-ink"
              />
            </div>
            <Button
              variant="secondary"
              onClick={() => setShowEnContext((v) => !v)}
            >
              {showEnContext ? ar.english.explanationToggleEn : ar.english.explanationToggleAr}
            </Button>
          </div>

          <div className="space-y-3">
            {filtered.map((term) => {
              const isAdded = addedIds.has(term.id);
              return (
                <Card key={term.id} className="space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-ink">
                        <BdiLtr>{term.en}</BdiLtr>
                      </h2>
                      <p className="text-sm font-bold text-pulse">{term.ar}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {term.reviewStatus === 'ai-draft' && (
                        <Badge variant="draft">{ar.legal.aiDraftBadge}</Badge>
                      )}
                      {hasVoice && (
                        <button
                          type="button"
                          aria-label={ar.english.pronounceAria}
                          onClick={() => speakEnglishTerm(term.en)}
                          className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-xl border border-border bg-surface text-clinical hover:bg-surface-subtle"
                        >
                          <Volume2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-ink">{term.definitionAr}</p>

                  <div className="rounded-xl bg-surface-subtle p-3 text-xs leading-relaxed">
                    {showEnContext ? (
                      <>
                        <p className="text-ink">
                          <BdiLtr>{term.exampleEn}</BdiLtr>
                        </p>
                        <p className="mt-1 text-ink-muted">{term.exampleAr}</p>
                      </>
                    ) : (
                      <p className="text-ink">{term.exampleAr}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1">
                      {term.tags.map((tag) => (
                        <Badge key={tag} variant="neutral">
                          #{tag}
                        </Badge>
                      ))}
                    </div>
                    <Button
                      variant={isAdded ? 'ghost' : 'secondary'}
                      onClick={async () => {
                        await addTermToFlashcards(term);
                        setAddedIds((prev) => new Set(prev).add(term.id));
                      }}
                    >
                      {!isAdded && <Plus className="h-4 w-4" aria-hidden="true" />}
                      <span>
                        {isAdded ? ar.english.addedToFlashcards : ar.english.addToFlashcards}
                      </span>
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
