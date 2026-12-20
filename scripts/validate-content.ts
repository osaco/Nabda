import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import {
  AttributionsFileSchema,
  CourseSchema,
  DeckSchema,
  DeviceSchema,
  QuestionSchema,
  ScenarioSchema,
  TermSchema,
} from '../src/core/schemas/content.ts';

const CONTENT_ROOT = path.resolve(process.cwd(), 'content');

const DIRECTORY_SCHEMAS: Record<string, z.ZodTypeAny> = {
  courses: z.union([CourseSchema, z.array(CourseSchema)]),
  devices: z.union([DeviceSchema, z.array(DeviceSchema)]),
  decks: z.union([DeckSchema, z.array(DeckSchema)]),
  questions: z.union([QuestionSchema, z.array(QuestionSchema)]),
  terms: z.union([TermSchema, z.array(TermSchema)]),
  scenarios: z.union([ScenarioSchema, z.array(ScenarioSchema)]),
};

function validateJsonFile(filePath: string, schema: z.ZodTypeAny): string | null {
  let raw: string;
  try {
    raw = fs.readFileSync(filePath, 'utf-8');
  } catch (err) {
    return `Cannot read ${filePath}: ${(err as Error).message}`;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    return `Invalid JSON in ${filePath}: ${(err as Error).message}`;
  }

  const result = schema.safeParse(parsed);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`)
      .join('\n');
    return `Schema validation failed in ${path.relative(process.cwd(), filePath)}:\n${issues}`;
  }
  return null;
}

function main(): void {
  const errors: string[] = [];
  let checkedCount = 0;

  const attrPath = path.join(CONTENT_ROOT, 'ATTRIBUTIONS.json');
  if (!fs.existsSync(attrPath)) {
    errors.push('Missing required file: content/ATTRIBUTIONS.json');
  } else {
    checkedCount += 1;
    const err = validateJsonFile(attrPath, AttributionsFileSchema);
    if (err) errors.push(err);
  }

  for (const [dirName, schema] of Object.entries(DIRECTORY_SCHEMAS)) {
    const dirPath = path.join(CONTENT_ROOT, dirName);
    if (!fs.existsSync(dirPath)) continue;

    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
      checkedCount += 1;
      const err = validateJsonFile(path.join(dirPath, entry.name), schema);
      if (err) errors.push(err);
    }
  }

  if (errors.length > 0) {
    console.error('Content validation FAILED:\n');
    for (const e of errors) {
      console.error(e);
    }
    process.exit(1);
  }

  console.log(`Content validation passed (${checkedCount} file(s) checked).`);
}

main();
