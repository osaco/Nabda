import { describe, expect, it } from 'vitest';
import {
  AttributionsFileSchema,
  CardSchema,
  PackManifestSchema,
  TermSchema,
} from '@/core/schemas/content';

describe('Content Zod Schemas', () => {
  it('validates a basic flashcard with ai-draft status', () => {
    const result = CardSchema.safeParse({
      id: 'card-1',
      version: 1,
      reviewStatus: 'ai-draft',
      sources: [{ title: 'Original Nabda Draft', license: 'OWN' }],
      tags: ['ecg'],
      kind: 'basic',
      front: 'ما هي وحدة قياس الممانعة الكهربائية؟',
      back: 'الأوم (Ohm — Ω)',
    });
    expect(result.success).toBe(true);
  });

  it('rejects occlusion masks outside normalized 0..1 range', () => {
    const result = CardSchema.safeParse({
      id: 'card-occ-1',
      version: 1,
      reviewStatus: 'ai-draft',
      sources: [{ title: 'Original', license: 'OWN' }],
      tags: ['monitor'],
      kind: 'occlusion',
      imageId: 'img-1',
      masks: [{ id: 'm1', x: 1.5, y: 0.2, w: 0.2, h: 0.2, label: 'ECG' }],
    });
    expect(result.success).toBe(false);
  });

  it('validates a medical English term', () => {
    const result = TermSchema.safeParse({
      id: 'term-impedance',
      version: 1,
      reviewStatus: 'ai-draft',
      sources: [{ title: 'Nabda Glossary', license: 'OWN' }],
      tags: ['electronics'],
      en: 'Impedance',
      ar: 'الممانعة',
      pos: 'noun',
      definitionAr: 'المقاومة الكلية التي تبديها الدائرة لمرور التيار المتردد.',
      exampleEn: 'High electrode-skin impedance degrades the ECG signal.',
      exampleAr: 'ارتفاع ممانعة القطب والجلد يُضعف جودة إشارة تخطيط القلب.',
      relatedDeviceIds: ['patient-monitor'],
    });
    expect(result.success).toBe(true);
  });

  it('rejects invalid sha256 in PackManifest', () => {
    const result = PackManifestSchema.safeParse({
      id: 'pack-1',
      titleAr: 'حزمة الأجهزة الطبية 1',
      version: 1,
      sizeBytes: 1024,
      sha256: 'not-a-valid-hash',
      contents: ['data/terms.json'],
      minAppVersion: '0.1.0',
      createdAt: '2026-12-20T12:00:00.000Z',
    });
    expect(result.success).toBe(false);
  });

  it('validates ATTRIBUTIONS.json structure', () => {
    const result = AttributionsFileSchema.safeParse({
      attributions: [
        {
          id: 'font-tajawal',
          title: 'Tajawal',
          author: 'Boutros International',
          url: 'https://fonts.google.com/specimen/Tajawal',
          license: 'OFL',
        },
      ],
    });
    expect(result.success).toBe(true);
  });
});
