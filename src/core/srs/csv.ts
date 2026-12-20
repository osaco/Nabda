import DOMPurify from 'dompurify';
import type { Card } from '@/core/schemas/content';

export interface ParsedCsvCard {
  front: string;
  back: string;
  tags: string[];
}

function sanitizeText(raw: string): string {
  return DOMPurify.sanitize(raw, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] }).trim();
}

function parseDelimitedLine(line: string, delimiter: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

/**
 * Parses CSV or TSV (Anki text export compatible: front, back, optional tags).
 */
export function parseCardsCsv(input: string): ParsedCsvCard[] {
  const lines = input
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  const cards: ParsedCsvCard[] = [];

  for (let idx = 0; idx < lines.length; idx += 1) {
    const line = lines[idx]!;
    const delimiter = line.includes('\t') ? '\t' : ',';
    const cols = parseDelimitedLine(line, delimiter);
    if (cols.length < 2) continue;

    const front = sanitizeText(cols[0] ?? '');
    const back = sanitizeText(cols[1] ?? '');

    // Skip header row if present
    if (
      idx === 0 &&
      front.toLowerCase() === 'front' &&
      back.toLowerCase() === 'back'
    ) {
      continue;
    }

    if (!front || !back) continue;

    const rawTags = sanitizeText(cols[2] ?? '');
    const tags = rawTags
      ? rawTags
          .split(/[;\s]+/)
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    cards.push({ front, back, tags });
  }

  return cards;
}

function escapeCsvField(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportCardsToCsv(cards: Card[]): string {
  const rows: string[] = ['front,back,tags'];
  for (const card of cards) {
    if (card.kind === 'basic') {
      rows.push(
        [
          escapeCsvField(card.front),
          escapeCsvField(card.back),
          escapeCsvField(card.tags.join(' ')),
        ].join(','),
      );
    } else if (card.kind === 'cloze') {
      rows.push(
        [
          escapeCsvField(card.text),
          escapeCsvField(card.text.replace(/\{\{c\d+::(.*?)\}\}/g, '$1')),
          escapeCsvField(card.tags.join(' ')),
        ].join(','),
      );
    }
  }
  return rows.join('\n');
}
