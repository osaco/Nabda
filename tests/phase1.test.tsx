import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { db } from '@/core/db';
import { ar } from '@/core/i18n/ar';
import { EnglishPage } from '@/features/english/EnglishPage';
import { FlashcardsPage } from '@/features/flashcards/FlashcardsPage';

describe('Phase 1 Integration — Flashcards & Medical English', () => {
  beforeEach(async () => {
    await db.decks.clear();
    await db.cards.clear();
    await db.cardStates.clear();
    await db.terms.clear();
    await db.studyStats.clear();
  });

  it('completes an offline Flashcards study session and persists SRS progress', async () => {
    const now = Date.now();
    await db.decks.put({
      id: 'deck-test',
      titleAr: 'مجموعة العناية المركزة',
      source: 'user',
      updatedAt: now,
    });
    await db.cards.put({
      id: 'card-1',
      deckId: 'deck-test',
      card: {
        id: 'card-1',
        version: 1,
        reviewStatus: 'ai-draft',
        sources: [{ title: 'Own', license: 'OWN' }],
        tags: ['icu'],
        kind: 'basic',
        front: 'ما هي وحدة قياس التردد؟',
        back: 'الهيرتز (Hz)',
      },
    });

    render(<FlashcardsPage />);

    const studyBtn = await screen.findByRole('button', { name: ar.flashcards.studyBtn });
    fireEvent.click(studyBtn);

    expect(await screen.findByText('ما هي وحدة قياس التردد؟')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: ar.flashcards.revealBtn }));
    expect(screen.getByText('الهيرتز (Hz)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /جيد/ }));
    expect(await screen.findByText(ar.flashcards.sessionDoneTitle)).toBeInTheDocument();

    const savedState = await db.cardStates.get('card-1');
    expect(savedState?.intervalDays).toBe(3);
    expect(savedState?.reps).toBe(1);
  });

  it('loads 110 built-in medical terms, filters by query, and adds EN/AR cards to flashcards', async () => {
    render(<EnglishPage />);

    const loadBtn = await screen.findByRole('button', { name: ar.english.loadBuiltInBtn });
    fireEvent.click(loadBtn);

    await waitFor(async () => {
      expect(await db.terms.count()).toBe(110);
    });

    const searchInput = screen.getByPlaceholderText(ar.english.searchPlaceholder);
    fireEvent.change(searchInput, { target: { value: 'Impedance' } });

    expect(await screen.findByText('الممانعة')).toBeInTheDocument();
    const addButtons = screen.getAllByRole('button', { name: ar.english.addToFlashcards });
    fireEvent.click(addButtons[0]!);

    await waitFor(async () => {
      const cards = await db.cards.toArray();
      expect(cards.length).toBeGreaterThanOrEqual(2);
    });
  });
});
