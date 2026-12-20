import DOMPurify from 'dompurify';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { z } from 'zod';
import {
  db,
  type NabdaDatabase,
  type StoredDeck,
  type StoredMedia,
} from '@/core/db';
import {
  CardStateSchema,
  DeckSchema,
  PackManifestSchema,
  TermSchema,
  type CardState,
  type Deck,
  type PackManifest,
  type Term,
} from '@/core/schemas/content';

export const MAX_PACK_COMPRESSED_BYTES = 25 * 1024 * 1024;
export const MAX_PACK_UNCOMPRESSED_BYTES = 60 * 1024 * 1024;
export const CURRENT_APP_VERSION = '0.1.0';

const StoredMediaSchema = z.object({
  id: z.string().min(1),
  mimeType: z.string().regex(/^image\/(png|jpeg|webp|svg\+xml)$/),
  dataUrl: z.string().startsWith('data:image/'),
  sizeBytes: z.number().int().nonnegative(),
  createdAt: z.number().int().nonnegative(),
});

export interface ExportPackInput {
  id: string;
  titleAr: string;
  version: number;
  decks?: Deck[];
  cardStates?: CardState[];
  terms?: Term[];
  media?: StoredMedia[];
}

export interface ImportPackResult {
  manifest: PackManifest;
  decksImported: number;
  cardsImported: number;
  statesImported: number;
  termsImported: number;
  mediaImported: number;
}

function sanitizeString(value: string): string {
  return DOMPurify.sanitize(value, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] });
}

function sanitizeDeck(deck: Deck): Deck {
  return {
    ...deck,
    titleAr: sanitizeString(deck.titleAr),
    titleEn: deck.titleEn ? sanitizeString(deck.titleEn) : undefined,
    descriptionAr: deck.descriptionAr ? sanitizeString(deck.descriptionAr) : undefined,
    cards: deck.cards.map((card) => {
      if (card.kind === 'basic') {
        return {
          ...card,
          front: sanitizeString(card.front),
          back: sanitizeString(card.back),
        };
      }
      if (card.kind === 'cloze') {
        return {
          ...card,
          text: sanitizeString(card.text),
        };
      }
      return {
        ...card,
        masks: card.masks.map((m) => ({
          ...m,
          label: sanitizeString(m.label),
        })),
      };
    }),
  };
}

function sanitizeTerm(term: Term): Term {
  return {
    ...term,
    en: sanitizeString(term.en),
    ar: sanitizeString(term.ar),
    definitionAr: sanitizeString(term.definitionAr),
    exampleEn: sanitizeString(term.exampleEn),
    exampleAr: sanitizeString(term.exampleAr),
  };
}

export async function computePayloadSha256(files: Record<string, Uint8Array>): Promise<string> {
  const keys = Object.keys(files)
    .filter((k) => k !== 'manifest.json')
    .sort();

  const chunks: Uint8Array[] = [];
  let totalLength = 0;

  for (const key of keys) {
    const header = strToU8(`${key}\0`);
    const body = files[key]!;
    chunks.push(header, body);
    totalLength += header.byteLength + body.byteLength;
  }

  const combined = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const digest = await globalThis.crypto.subtle.digest('SHA-256', combined);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function exportPackToNabda(
  input: ExportPackInput,
): Promise<{ bytes: Uint8Array; manifest: PackManifest; filename: string }> {
  const payloadFiles: Record<string, Uint8Array> = {};

  if (input.decks && input.decks.length > 0) {
    payloadFiles['data/decks.json'] = strToU8(JSON.stringify(input.decks));
  }
  if (input.cardStates && input.cardStates.length > 0) {
    payloadFiles['data/cardStates.json'] = strToU8(JSON.stringify(input.cardStates));
  }
  if (input.terms && input.terms.length > 0) {
    payloadFiles['data/terms.json'] = strToU8(JSON.stringify(input.terms));
  }
  if (input.media && input.media.length > 0) {
    payloadFiles['data/media.json'] = strToU8(JSON.stringify(input.media));
  }

  const sha256 = await computePayloadSha256(payloadFiles);
  const contents = Object.keys(payloadFiles).sort();

  const preliminaryManifest: PackManifest = {
    id: input.id,
    titleAr: input.titleAr,
    version: input.version,
    sizeBytes: 0,
    sha256,
    contents,
    minAppVersion: CURRENT_APP_VERSION,
    createdAt: new Date().toISOString(),
  };

  const allFiles: Record<string, Uint8Array> = {
    ...payloadFiles,
    'manifest.json': strToU8(JSON.stringify(preliminaryManifest, null, 2)),
  };

  let bytes = zipSync(allFiles, { level: 6 });
  const finalManifest: PackManifest = { ...preliminaryManifest, sizeBytes: bytes.byteLength };
  allFiles['manifest.json'] = strToU8(JSON.stringify(finalManifest, null, 2));
  bytes = zipSync(allFiles, { level: 6 });

  const safeId = input.id.replace(/[^a-zA-Z0-9_-]/g, '-');
  return {
    bytes,
    manifest: { ...finalManifest, sizeBytes: bytes.byteLength },
    filename: `${safeId}.nabda`,
  };
}

export async function exportDeckFromDb(
  deckId: string,
  database: NabdaDatabase = db,
): Promise<{ bytes: Uint8Array; manifest: PackManifest; filename: string }> {
  const deckRow = await database.decks.get(deckId);
  if (!deckRow) {
    throw new Error('المجموعة غير موجودة.');
  }

  const cardRows = await database.cards.where('deckId').equals(deckId).toArray();
  const stateRows = await database.cardStates.where('deckId').equals(deckId).toArray();

  const mediaIds = new Set<string>();
  for (const row of cardRows) {
    if (row.card.kind === 'occlusion') {
      mediaIds.add(row.card.imageId);
    }
  }
  const mediaRows =
    mediaIds.size > 0
      ? (await database.media.bulkGet(Array.from(mediaIds))).filter(
          (m): m is StoredMedia => m !== undefined,
        )
      : [];

  const deckPayload: Deck = {
    id: deckRow.id,
    version: 1,
    reviewStatus: 'ai-draft',
    sources: [{ title: deckRow.titleAr, license: 'OWN' }],
    tags: [],
    titleAr: deckRow.titleAr,
    titleEn: deckRow.titleEn,
    descriptionAr: deckRow.descriptionAr,
    cards: cardRows.map((r) => r.card),
  };

  return exportPackToNabda({
    id: `deck-${deckRow.id}`,
    titleAr: deckRow.titleAr,
    version: 1,
    decks: [deckPayload],
    cardStates: stateRows,
    media: mediaRows,
  });
}

export async function importPackFromNabda(
  bytes: Uint8Array,
  database: NabdaDatabase = db,
): Promise<ImportPackResult> {
  if (bytes.byteLength === 0) {
    throw new Error('الملف فارغ ولا يمكن استيراده.');
  }
  if (bytes.byteLength > MAX_PACK_COMPRESSED_BYTES) {
    throw new Error('حجم ملف .nabda يتجاوز الحد المسموح (25 MB).');
  }

  let unzipped: Record<string, Uint8Array>;
  try {
    unzipped = unzipSync(bytes);
  } catch {
    throw new Error('ملف .nabda تالف أو ليس بصيغة أرشيف صالحة.');
  }

  let totalUncompressed = 0;
  for (const [entryPath, data] of Object.entries(unzipped)) {
    if (entryPath.includes('..') || entryPath.startsWith('/')) {
      throw new Error('مسار غير آمن داخل ملف الحزمة.');
    }
    totalUncompressed += data.byteLength;
    if (totalUncompressed > MAX_PACK_UNCOMPRESSED_BYTES) {
      throw new Error('حجم البيانات بعد فك الضغط يتجاوز الحد الآمن.');
    }
  }

  const manifestBytes = unzipped['manifest.json'];
  if (!manifestBytes) {
    throw new Error('ملف manifest.json مفقود داخل الحزمة.');
  }

  let rawManifest: unknown;
  try {
    rawManifest = JSON.parse(strFromU8(manifestBytes));
  } catch {
    throw new Error('تعذّر قراءة manifest.json بصيغة JSON صالحة.');
  }

  const manifestResult = PackManifestSchema.strict().safeParse(rawManifest);
  if (!manifestResult.success) {
    throw new Error('بيانات manifest.json غير صالحة أو تحتوي حقولاً غير معروفة.');
  }
  const manifest = manifestResult.data;

  const actualHash = await computePayloadSha256(unzipped);
  if (actualHash.toLowerCase() !== manifest.sha256.toLowerCase()) {
    throw new Error('فشل التحقق من سلامة الحزمة (بصمة SHA-256 غير مطابقة).');
  }

  let decks: Deck[] = [];
  if (unzipped['data/decks.json']) {
    const parsed = z
      .array(DeckSchema)
      .safeParse(JSON.parse(strFromU8(unzipped['data/decks.json']!)));
    if (!parsed.success) {
      throw new Error('بيانات مجموعات البطاقات داخل الحزمة غير صالحة.');
    }
    decks = parsed.data.map(sanitizeDeck);
  }

  let cardStates: CardState[] = [];
  if (unzipped['data/cardStates.json']) {
    const parsed = z
      .array(CardStateSchema)
      .safeParse(JSON.parse(strFromU8(unzipped['data/cardStates.json']!)));
    if (!parsed.success) {
      throw new Error('بيانات تقدم المراجعة (SRS) داخل الحزمة غير صالحة.');
    }
    cardStates = parsed.data;
  }

  let terms: Term[] = [];
  if (unzipped['data/terms.json']) {
    const parsed = z
      .array(TermSchema)
      .safeParse(JSON.parse(strFromU8(unzipped['data/terms.json']!)));
    if (!parsed.success) {
      throw new Error('بيانات القاموس الطبي داخل الحزمة غير صالحة.');
    }
    terms = parsed.data.map(sanitizeTerm);
  }

  let media: StoredMedia[] = [];
  if (unzipped['data/media.json']) {
    const parsed = z
      .array(StoredMediaSchema)
      .safeParse(JSON.parse(strFromU8(unzipped['data/media.json']!)));
    if (!parsed.success) {
      throw new Error('بيانات الوسائط المرفقة داخل الحزمة غير صالحة.');
    }
    media = parsed.data;
  }

  let cardsImported = 0;
  const now = Date.now();

  await database.transaction(
    'rw',
    [database.decks, database.cards, database.cardStates, database.terms, database.media, database.installedPacks],
    async () => {
      for (const deck of decks) {
        const storedDeck: StoredDeck = {
          id: deck.id,
          titleAr: deck.titleAr,
          titleEn: deck.titleEn,
          descriptionAr: deck.descriptionAr,
          source: 'pack',
          packId: manifest.id,
          updatedAt: now,
        };
        await database.decks.put(storedDeck);

        const cardRows = deck.cards.map((card) => ({
          id: card.id,
          deckId: deck.id,
          card,
        }));
        if (cardRows.length > 0) {
          await database.cards.bulkPut(cardRows);
          cardsImported += cardRows.length;
        }
      }

      if (cardStates.length > 0) {
        await database.cardStates.bulkPut(cardStates);
      }

      if (terms.length > 0) {
        await database.terms.bulkPut(terms);
      }

      if (media.length > 0) {
        await database.media.bulkPut(media);
      }

      await database.installedPacks.put({
        id: manifest.id,
        manifest,
        installedAt: now,
      });
    },
  );

  return {
    manifest,
    decksImported: decks.length,
    cardsImported,
    statesImported: cardStates.length,
    termsImported: terms.length,
    mediaImported: media.length,
  };
}

export async function shareOrDownloadPack(
  bytes: Uint8Array,
  filename: string,
  title: string,
): Promise<'shared' | 'downloaded'> {
  const blob = new Blob([bytes as BlobPart], { type: 'application/octet-stream' });
  const file = new File([blob], filename, { type: 'application/octet-stream' });

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    await navigator.share({ files: [file], title });
    return 'shared';
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}
