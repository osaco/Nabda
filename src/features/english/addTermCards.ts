import { db } from '@/core/db';
import type { Term } from '@/core/schemas/content';

export const MEDICAL_ENGLISH_DECK_ID = 'deck-medical-english';

export async function addTermToFlashcards(term: Term): Promise<void> {
  const now = Date.now();
  await db.transaction('rw', [db.decks, db.cards], async () => {
    const existingDeck = await db.decks.get(MEDICAL_ENGLISH_DECK_ID);
    if (!existingDeck) {
      await db.decks.put({
        id: MEDICAL_ENGLISH_DECK_ID,
        titleAr: 'المصطلحات الطبية الهندسية',
        titleEn: 'Medical English Glossary',
        descriptionAr: 'بطاقات EN↔AR مضافة من قاموس المصطلحات الطبية.',
        source: 'user',
        updatedAt: now,
      });
    } else {
      await db.decks.update(MEDICAL_ENGLISH_DECK_ID, { updatedAt: now });
    }

    const enToArId = `term-card-${term.id}-en-ar`;
    const arToEnId = `term-card-${term.id}-ar-en`;

    await db.cards.bulkPut([
      {
        id: enToArId,
        deckId: MEDICAL_ENGLISH_DECK_ID,
        card: {
          id: enToArId,
          version: 1,
          reviewStatus: term.reviewStatus,
          sources: term.sources,
          tags: ['english', ...term.tags],
          kind: 'basic',
          front: `ما معنى المصطلح الطبي الهندسي: ${term.en}؟`,
          back: `${term.ar} — ${term.definitionAr}`,
        },
      },
      {
        id: arToEnId,
        deckId: MEDICAL_ENGLISH_DECK_ID,
        card: {
          id: arToEnId,
          version: 1,
          reviewStatus: term.reviewStatus,
          sources: term.sources,
          tags: ['english', ...term.tags],
          kind: 'basic',
          front: `ما المقابل الإنجليزي لمصطلح: ${term.ar}؟`,
          back: `${term.en}\n${term.exampleEn}`,
        },
      },
    ]);
  });
}
