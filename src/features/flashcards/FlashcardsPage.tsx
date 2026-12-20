import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Download,
  Flame,
  Plus,
  Settings2,
  Share2,
  Trash2,
  Upload,
} from 'lucide-react';
import courseDecksJson from '../../../content/decks/course-decks.json';
import { db, ensureStudyStats, type StoredDeck, type StudyStats } from '@/core/db';
import { ar } from '@/core/i18n/ar';
import { useLocaleStore } from '@/core/i18n/locale';
import { exportDeckFromDb, shareOrDownloadPack } from '@/core/pack';
import type { Deck } from '@/core/schemas/content';
import { exportCardsToCsv, parseCardsCsv } from '@/core/srs/csv';
import { createInitialCardState, isDue, isLeech } from '@/core/srs/engine';
import { Badge } from '@/ui/Badge';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { AddCardModal } from './AddCardModal';
import { StudySession, type StudyItem } from './StudySession';

interface DeckSummary {
  deck: StoredDeck;
  total: number;
  due: number;
}

export function FlashcardsPage() {
  const locale = useLocaleStore((state) => state.locale);
  const [summaries, setSummaries] = useState<DeckSummary[]>([]);
  const [leechItems, setLeechItems] = useState<StudyItem[]>([]);
  const [stats, setStats] = useState<StudyStats | null>(null);
  const [activeSession, setActiveSession] = useState<{
    title: string;
    items: StudyItem[];
  } | null>(null);
  const [addCardDeckId, setAddCardDeckId] = useState<string | null>(null);
  const [showCreateDeck, setShowCreateDeck] = useState(false);
  const [showLimits, setShowLimits] = useState(false);
  const [newDeckTitle, setNewDeckTitle] = useState('');
  const [newDeckDesc, setNewDeckDesc] = useState('');
  const [newLimitInput, setNewLimitInput] = useState(15);
  const [reviewLimitInput, setReviewLimitInput] = useState(100);
  const [notice, setNotice] = useState<string | null>(null);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  const loadAll = useCallback(async () => {
    const now = Date.now();
    const [decks, cards, states, currentStats] = await Promise.all([
      db.decks.orderBy('updatedAt').reverse().toArray(),
      db.cards.toArray(),
      db.cardStates.toArray(),
      ensureStudyStats(),
    ]);

    const stateMap = new Map(states.map((s) => [s.cardId, s]));
    const cardsByDeck = new Map<string, typeof cards>();
    const leeches: StudyItem[] = [];

    for (const row of cards) {
      const list = cardsByDeck.get(row.deckId) ?? [];
      list.push(row);
      cardsByDeck.set(row.deckId, list);

      const st = stateMap.get(row.id);
      if (st && isLeech(st)) {
        leeches.push({ storedCard: row, state: st });
      }
    }

    const deckSummaries: DeckSummary[] = decks.map((deck) => {
      const deckCards = cardsByDeck.get(deck.id) ?? [];
      let dueCount = 0;
      for (const c of deckCards) {
        const st = stateMap.get(c.id);
        if (!st || isDue(st, now)) {
          dueCount += 1;
        }
      }
      return { deck, total: deckCards.length, due: dueCount };
    });

    setSummaries(deckSummaries);
    setLeechItems(leeches);
    setStats(currentStats);
    setNewLimitInput(currentStats.dailyNewLimit);
    setReviewLimitInput(currentStats.dailyReviewLimit);
  }, []);

  const handleSeedCourseDecks = async () => {
    const decks = courseDecksJson as Deck[];
    const now = Date.now();
    let addedDecks = 0;
    let addedCards = 0;
    try {
      await db.transaction('rw', [db.decks, db.cards], async () => {
        for (const deck of decks) {
          if (!(await db.decks.get(deck.id))) {
            await db.decks.put({
              id: deck.id,
              titleAr: deck.titleAr,
              titleEn: deck.titleEn,
              descriptionAr: deck.descriptionAr,
              source: 'builtin',
              updatedAt: now,
            });
            addedDecks += 1;
          }
          for (const card of deck.cards) {
            if (!(await db.cards.get(card.id))) {
              await db.cards.put({ id: card.id, deckId: deck.id, card });
              addedCards += 1;
            }
          }
        }
      });
      await loadAll();
      setNotice(
        addedDecks + addedCards > 0
          ? ar.flashcards.seedCourseDecksSuccess
          : ar.flashcards.seedCourseDecksAlready,
      );
    } catch {
      setNotice(ar.flashcards.seedCourseDecksError);
    }
  };

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const startDeckStudy = async (deck: StoredDeck) => {
    const now = Date.now();
    const [deckCards, deckStates, currentStats] = await Promise.all([
      db.cards.where('deckId').equals(deck.id).toArray(),
      db.cardStates.where('deckId').equals(deck.id).toArray(),
      ensureStudyStats(),
    ]);
    const stateMap = new Map(deckStates.map((s) => [s.cardId, s]));
    const remainingNew = Math.max(0, currentStats.dailyNewLimit - currentStats.newToday);
    const remainingRev = Math.max(0, currentStats.dailyReviewLimit - currentStats.reviewedToday);

    const reviewQueue: StudyItem[] = [];
    const newQueue: StudyItem[] = [];

    for (const row of deckCards) {
      const existing = stateMap.get(row.id);
      if (!existing) {
        if (newQueue.length < remainingNew) {
          newQueue.push({
            storedCard: row,
            state: createInitialCardState(row.id, deck.id, now),
          });
        }
      } else if (isDue(existing, now) && reviewQueue.length < remainingRev) {
        reviewQueue.push({ storedCard: row, state: existing });
      }
    }

    setActiveSession({
      title: locale === 'en' ? deck.titleEn ?? deck.titleAr : deck.titleAr,
      items: [...reviewQueue, ...newQueue],
    });
  };

  const handleCreateDeck = async () => {
    if (!newDeckTitle.trim()) return;
    await db.decks.put({
      id: `user-deck-${Date.now()}`,
      titleAr: newDeckTitle.trim(),
      descriptionAr: newDeckDesc.trim() || undefined,
      source: 'user',
      updatedAt: Date.now(),
    });
    setNewDeckTitle('');
    setNewDeckDesc('');
    setShowCreateDeck(false);
    await loadAll();
  };

  const handleDeleteDeck = async (deckId: string) => {
    await db.transaction('rw', [db.decks, db.cards, db.cardStates], async () => {
      await db.decks.delete(deckId);
      await db.cards.where('deckId').equals(deckId).delete();
      await db.cardStates.where('deckId').equals(deckId).delete();
    });
    await loadAll();
  };

  const handleExportNabda = async (deck: StoredDeck) => {
    const { bytes, filename } = await exportDeckFromDb(deck.id);
    await shareOrDownloadPack(bytes, filename, deck.titleAr);
    setNotice(ar.flashcards.deckShareNote);
  };

  const handleExportCsv = async (deck: StoredDeck) => {
    const rows = await db.cards.where('deckId').equals(deck.id).toArray();
    const csv = exportCardsToCsv(rows.map((r) => r.card));
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${deck.id}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleCsvImport = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const parsed = parseCardsCsv(text);
    if (parsed.length === 0) {
      setNotice(ar.flashcards.csvImportError);
      return;
    }
    const deckId = `csv-${Date.now()}`;
    const title = file.name.replace(/\.(csv|tsv|txt)$/i, '') || 'مجموعة مستوردة';
    await db.decks.put({
      id: deckId,
      titleAr: title,
      source: 'user',
      updatedAt: Date.now(),
    });
    await db.cards.bulkPut(
      parsed.map((item, idx) => ({
        id: `${deckId}-c-${idx}`,
        deckId,
        card: {
          id: `${deckId}-c-${idx}`,
          version: 1,
          reviewStatus: 'reviewed',
          sources: [{ title: 'CSV Import', license: 'OWN' }],
          tags: item.tags,
          kind: 'basic',
          front: item.front,
          back: item.back,
        },
      })),
    );
    setNotice(`${ar.flashcards.csvImportSuccess} (${parsed.length})`);
    await loadAll();
  };

  const handleSaveLimits = async () => {
    const current = await ensureStudyStats();
    await db.studyStats.put({
      ...current,
      dailyNewLimit: Math.max(1, Math.min(200, newLimitInput)),
      dailyReviewLimit: Math.max(1, Math.min(500, reviewLimitInput)),
    });
    setShowLimits(false);
    await loadAll();
  };

  if (activeSession) {
    return (
      <StudySession
        deckTitle={activeSession.title}
        initialQueue={activeSession.items}
        onExit={() => {
          setActiveSession(null);
          void loadAll();
        }}
      />
    );
  }

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-xl font-bold text-ink">{ar.flashcards.title}</h1>
        <p className="text-sm text-ink-muted">{ar.flashcards.subtitle}</p>
      </header>

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setShowCreateDeck(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{ar.flashcards.newDeckBtn}</span>
        </Button>
        <Button variant="secondary" onClick={() => csvInputRef.current?.click()}>
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span>{ar.flashcards.importCsvBtn}</span>
        </Button>
        <Button variant="secondary" onClick={() => setShowLimits(true)}>
          <Settings2 className="h-4 w-4" aria-hidden="true" />
          <span>{ar.flashcards.dailyLimitsBtn}</span>
        </Button>
        <Button variant="secondary" onClick={() => void handleSeedCourseDecks()}>
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span>{ar.flashcards.seedCourseDecksBtn}</span>
        </Button>
        <input
          ref={csvInputRef}
          type="file"
          accept=".csv,.tsv,.txt"
          className="hidden"
          onChange={(e) => {
            void handleCsvImport(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </div>

      {notice && (
        <div
          role="status"
          className="rounded-xl border border-pulse/40 bg-pulse-soft/60 px-3.5 py-2.5 text-xs text-ink"
        >
          {notice}
        </div>
      )}

      {leechItems.length > 0 && (
        <Card className="border-alarm-high/40 bg-alarm-high/5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-alarm-high" aria-hidden="true" />
              <h2 className="text-sm font-bold text-ink">{ar.flashcards.leechesDeckTitle}</h2>
            </div>
            <Badge variant="alarm">{leechItems.length}</Badge>
          </div>
          <p className="text-xs text-ink-muted">{ar.flashcards.leechesDeckDesc}</p>
          <Button
            variant="danger"
            onClick={() =>
              setActiveSession({ title: ar.flashcards.leechesDeckTitle, items: leechItems })
            }
          >
            {ar.flashcards.studyBtn}
          </Button>
        </Card>
      )}

      {summaries.length === 0 ? (
        <Card className="py-8 text-center">
          <p className="text-sm leading-relaxed text-ink-muted">{ar.flashcards.emptyDecks}</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {summaries.map(({ deck, total, due }) => (
            <Card key={deck.id} className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-ink">
                      {locale === 'en' ? deck.titleEn ?? deck.titleAr : deck.titleAr}
                    </h2>
                    {deck.source === 'builtin' && <Badge variant="draft">{ar.legal.aiDraftBadge}</Badge>}
                  </div>
                  {deck.descriptionAr && (
                    <p className="mt-0.5 text-xs text-ink-muted">{deck.descriptionAr}</p>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge variant={due > 0 ? 'pulse' : 'neutral'}>
                    {due} {ar.flashcards.dueBadge}
                  </Badge>
                  <Badge variant="neutral">
                    {total} {ar.flashcards.totalCardsLabel}
                  </Badge>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void startDeckStudy(deck)} disabled={total === 0}>
                  {ar.flashcards.studyBtn}
                </Button>
                <Button variant="secondary" onClick={() => setAddCardDeckId(deck.id)}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{ar.flashcards.addCardBtn}</span>
                </Button>
                <Button variant="secondary" onClick={() => void handleExportNabda(deck)}>
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  <span>{ar.flashcards.exportNabdaBtn}</span>
                </Button>
                <Button variant="ghost" onClick={() => void handleExportCsv(deck)}>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>{ar.flashcards.exportCsvBtn}</span>
                </Button>
                {deck.source === 'user' && (
                  <Button variant="ghost" onClick={() => void handleDeleteDeck(deck.id)}>
                    <Trash2 className="h-4 w-4 text-alarm-high" aria-hidden="true" />
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {showCreateDeck && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-surface-elevated p-5">
            <h2 className="text-lg font-bold text-ink">{ar.flashcards.createDeckTitle}</h2>
            <input
              type="text"
              value={newDeckTitle}
              onChange={(e) => setNewDeckTitle(e.target.value)}
              placeholder={ar.flashcards.deckTitlePlaceholder}
              className="min-h-touch w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink"
            />
            <input
              type="text"
              value={newDeckDesc}
              onChange={(e) => setNewDeckDesc(e.target.value)}
              placeholder={ar.flashcards.deckDescPlaceholder}
              className="min-h-touch w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink"
            />
            <div className="flex gap-2">
              <Button className="flex-1" onClick={() => void handleCreateDeck()}>
                {ar.flashcards.saveBtn}
              </Button>
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setShowCreateDeck(false)}
              >
                {ar.flashcards.cancelBtn}
              </Button>
            </div>
          </div>
        </div>
      )}

      {showLimits && stats && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-surface-elevated p-5">
            <h2 className="text-lg font-bold text-ink">{ar.flashcards.limitsTitle}</h2>
            <p className="text-xs text-ink-muted">
              {ar.flashcards.reviewedTodayLabel}: {stats.reviewedToday + stats.newToday}
            </p>
            <label className="block space-y-1">
              <span className="text-xs text-ink-muted">{ar.flashcards.dailyNewLabel}</span>
              <input
                type="number"
                min={1}
                max={200}
                value={newLimitInput}
                onChange={(e) => setNewLimitInput(Number(e.target.value))}
                className="min-h-touch w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-ink-muted">{ar.flashcards.dailyReviewLabel}</span>
              <input
                type="number"
                min={1}
                max={500}
                value={reviewLimitInput}
                onChange={(e) => setReviewLimitInput(Number(e.target.value))}
                className="min-h-touch w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink"
              />
            </label>
            <div className="flex gap-2">
              <Button className="flex-1" onClick={() => void handleSaveLimits()}>
                {ar.flashcards.saveBtn}
              </Button>
              <Button variant="secondary" className="flex-1" onClick={() => setShowLimits(false)}>
                {ar.flashcards.cancelBtn}
              </Button>
            </div>
          </div>
        </div>
      )}

      {addCardDeckId && (
        <AddCardModal
          deckId={addCardDeckId}
          onClose={() => setAddCardDeckId(null)}
          onSaved={() => {
            setAddCardDeckId(null);
            void loadAll();
          }}
        />
      )}
    </div>
  );
}
