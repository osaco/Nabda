import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EXPLORER_MODELS } from '@/features/explorer3d/models';
import attributions from '../content/ATTRIBUTIONS.json';

describe('offline 3D device assets', () => {
  it('ships every selected model as a valid local glTF binary', () => {
    for (const model of EXPLORER_MODELS) {
      const assetPath = resolve(process.cwd(), 'public', model.assetUrl.replace(/^\.\//, ''));
      const bytes = readFileSync(assetPath);
      expect(bytes.toString('ascii', 0, 4), model.id).toBe('glTF');
      expect(bytes.readUInt32LE(4), model.id).toBe(2);
      expect(bytes.readUInt32LE(8), model.id).toBe(bytes.byteLength);
    }
  });

  it('records a CC BY attribution for each local model', () => {
    const ids = new Set(attributions.attributions.map((entry) => entry.id));
    for (const model of EXPLORER_MODELS) {
      expect(ids.has(model.attributionId), model.id).toBe(true);
    }
    expect(attributions.attributions.filter((entry) => entry.id.startsWith('vinish-'))).toHaveLength(3);
  });
});
