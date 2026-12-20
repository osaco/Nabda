import { webcrypto } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { strToU8, zipSync } from 'fflate';
import { DeckSchema, PackManifestSchema, TermSchema, type Deck, type PackManifest, type Term } from '../src/core/schemas/content.ts';

if (!globalThis.crypto?.subtle) {
  Object.defineProperty(globalThis, 'crypto', { value: webcrypto });
}

const CONTENT_ROOT = path.resolve(process.cwd(), 'content');
const OUTPUT_DIR = path.resolve(process.cwd(), 'public', 'packs');

async function computePayloadSha256(files: Record<string, Uint8Array>): Promise<string> {
  const keys = Object.keys(files)
    .filter((k) => k !== 'manifest.json')
    .sort();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (const key of keys) {
    const header = strToU8(`${key}\0`);
    const body = files[key]!;
    chunks.push(header, body);
    total += header.byteLength + body.byteLength;
  }
  const combined = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    combined.set(c, offset);
    offset += c.byteLength;
  }
  const digest = await globalThis.crypto.subtle.digest('SHA-256', combined);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function readJsonFiles<T>(dirName: string, parseFn: (raw: unknown) => T[]): T[] {
  const dir = path.join(CONTENT_ROOT, dirName);
  if (!fs.existsSync(dir)) return [];
  const items: T[] = [];
  for (const entry of fs.readdirSync(dir)) {
    if (!entry.endsWith('.json')) continue;
    const raw = JSON.parse(fs.readFileSync(path.join(dir, entry), 'utf-8'));
    items.push(...parseFn(raw));
  }
  return items;
}

async function main(): Promise<void> {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const decks = readJsonFiles<Deck>('decks', (raw) =>
    Array.isArray(raw) ? raw.map((item) => DeckSchema.parse(item)) : [DeckSchema.parse(raw)],
  );
  const terms = readJsonFiles<Term>('terms', (raw) =>
    Array.isArray(raw) ? raw.map((item) => TermSchema.parse(item)) : [TermSchema.parse(raw)],
  );

  const payloadFiles: Record<string, Uint8Array> = {};
  if (decks.length > 0) {
    payloadFiles['data/decks.json'] = strToU8(JSON.stringify(decks));
  }
  if (terms.length > 0) {
    payloadFiles['data/terms.json'] = strToU8(JSON.stringify(terms));
  }

  const sha256 = await computePayloadSha256(payloadFiles);
  const totalCards = decks.reduce((sum, d) => sum + d.cards.length, 0);
  const packId = 'biomedical-core-v1';
  const fileName = `${packId}.nabda`;

  const draftManifest: PackManifest = {
    id: packId,
    titleAr: `الحزمة التأسيسية: البطاقات (${totalCards}) والقاموس الطبي (${terms.length} مصطلحاً)`,
    version: 3,
    sizeBytes: 0,
    sha256,
    contents: Object.keys(payloadFiles).sort(),
    minAppVersion: '0.1.0',
    createdAt: new Date().toISOString(),
  };

  const allFiles: Record<string, Uint8Array> = {
    ...payloadFiles,
    'manifest.json': strToU8(JSON.stringify(draftManifest, null, 2)),
  };

  let bytes = zipSync(allFiles, { level: 9 });
  const finalManifest: PackManifest = PackManifestSchema.parse({
    ...draftManifest,
    sizeBytes: bytes.byteLength,
  });
  allFiles['manifest.json'] = strToU8(JSON.stringify(finalManifest, null, 2));
  bytes = zipSync(allFiles, { level: 9 });
  finalManifest.sizeBytes = bytes.byteLength;

  fs.writeFileSync(path.join(OUTPUT_DIR, fileName), bytes);

  const catalog = {
    updatedAt: finalManifest.createdAt,
    packs: [
      {
        ...finalManifest,
        url: `./packs/${fileName}`,
        descriptionAr: `تتضمن ${terms.length} مصطلحاً هندسياً طبياً مع أمثلة سياقية و${totalCards} بطاقة تأسيسية في الأجهزة والسلامة والتصوير الطبي.`,
      },
    ],
  };

  fs.writeFileSync(path.join(OUTPUT_DIR, 'manifest.json'), JSON.stringify(catalog, null, 2));
  console.log(
    `Built ${fileName} (${bytes.byteLength} bytes, ${decks.length} deck(s), ${terms.length} term(s)).`,
  );
}

void main();
