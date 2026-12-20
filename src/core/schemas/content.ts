import { z } from 'zod';

export const LicenseSchema = z.enum([
  'CC0',
  'CC-BY',
  'CC-BY-SA',
  'PD',
  'OWN',
  'LINK-ONLY',
  'OFL',
]);

export const SourceSchema = z.object({
  title: z.string().min(1),
  url: z.string().url().optional(),
  author: z.string().min(1).optional(),
  license: LicenseSchema,
});

export const ContentMetaSchema = z.object({
  id: z.string().min(1),
  version: z.number().int().positive(),
  reviewStatus: z.enum(['ai-draft', 'reviewed']),
  needsReview: z.boolean().optional(),
  sources: z.array(SourceSchema).min(1),
  tags: z.array(z.string()),
});

const OcclusionMaskSchema = z.object({
  id: z.string().min(1),
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  w: z.number().gt(0).max(1),
  h: z.number().gt(0).max(1),
  label: z.string().min(1),
});

export const CardSchema = z.discriminatedUnion('kind', [
  ContentMetaSchema.extend({
    kind: z.literal('basic'),
    front: z.string().min(1),
    back: z.string().min(1),
  }),
  ContentMetaSchema.extend({
    kind: z.literal('cloze'),
    text: z.string().min(1),
  }),
  ContentMetaSchema.extend({
    kind: z.literal('occlusion'),
    imageId: z.string().min(1),
    masks: z.array(OcclusionMaskSchema).min(1),
  }),
]);

export const DeckSchema = ContentMetaSchema.extend({
  titleAr: z.string().min(1),
  titleEn: z.string().optional(),
  descriptionAr: z.string().optional(),
  cards: z.array(CardSchema),
});

export const CardStateSchema = z.object({
  cardId: z.string().min(1),
  deckId: z.string().min(1),
  due: z.number().int().nonnegative(),
  intervalDays: z.number().nonnegative(),
  ease: z.number().min(1.3),
  reps: z.number().int().nonnegative(),
  lapses: z.number().int().nonnegative(),
  state: z.enum(['new', 'learning', 'review', 'relearning']),
  lastReview: z.number().int().nonnegative().nullable(),
});

export const TermSchema = ContentMetaSchema.extend({
  en: z.string().min(1),
  ar: z.string().min(1),
  pos: z.string().min(1),
  definitionAr: z.string().min(1),
  exampleEn: z.string().min(1),
  exampleAr: z.string().min(1),
  relatedDeviceIds: z.array(z.string()),
});

export const QuestionOptionSchema = z.object({
  text: z.string().min(1),
  rationale: z.string().min(1),
});

export const QuestionSchema = ContentMetaSchema.extend({
  type: z.enum(['mcq', 'tf', 'numeric', 'hotspot', 'oral']),
  stem: z.string().min(1),
  stemEn: z.string().min(1).optional(),
  options: z.array(QuestionOptionSchema).optional(),
  optionsEn: z.array(QuestionOptionSchema).optional(),
  answer: z.union([z.string(), z.number(), z.boolean()]),
  tolerance: z.number().nonnegative().optional(),
  unit: z.string().optional(),
  explanation: z.string().min(1),
  explanationEn: z.string().min(1).optional(),
  topicTags: z.array(z.string()).min(1),
});

export const DeviceSchema = ContentMetaSchema.extend({
  nameAr: z.string().min(1),
  nameEn: z.string().min(1),
  departmentId: z.string().min(1),
  summary: z.string().min(1),
  principle: z.string().min(1),
  blockDiagram: z.object({
    nodes: z.array(
      z.object({
        id: z.string().min(1),
        labelAr: z.string().min(1),
        labelEn: z.string().min(1),
        info: z.string().min(1),
      }),
    ),
    edges: z.array(
      z.object({
        from: z.string().min(1),
        to: z.string().min(1),
        signal: z.string().optional(),
      }),
    ),
  }),
  sensors: z.array(z.string()),
  circuits: z.array(z.string()),
  faults: z.array(
    z.object({
      symptom: z.string().min(1),
      causes: z.array(z.string()).min(1),
      diagnosisSteps: z.array(z.string()).min(1),
    }),
  ),
  maintenance: z.object({
    tasks: z.array(z.string()),
    intervals: z.string(),
    calibration: z.array(z.string()),
  }),
  manuals: z.array(
    z.object({
      title: z.string().min(1),
      url: z.string().url(),
      license: z.literal('LINK-ONLY'),
    }),
  ),
  references: z.array(z.string()),
  quizSetId: z.string().optional(),
  simulatorId: z.string().optional(),
  model3dId: z.string().optional(),
  status: z.enum(['planned', 'draft', 'complete']),
});

export const ScenarioSchema = ContentMetaSchema.extend({
  deviceId: z.string().min(1),
  titleAr: z.string().min(1),
  reportAr: z.string().min(1),
  nodes: z.array(
    z.object({
      id: z.string().min(1),
      promptAr: z.string().min(1),
      options: z.array(
        z.object({
          id: z.string().min(1),
          labelAr: z.string().min(1),
          outcomeAr: z.string().min(1),
          nextNodeId: z.string().optional(),
          cost: z.number().nonnegative(),
        }),
      ),
    }),
  ),
  diagnosisChoices: z.array(
    z.object({
      id: z.string().min(1),
      labelAr: z.string().min(1),
      correct: z.boolean(),
    }),
  ),
  explanationAr: z.string().min(1),
});

export const CourseSchema = ContentMetaSchema.extend({
  titleAr: z.string().min(1),
  titleEn: z.string().min(1),
  chapters: z.array(
    z.object({
      id: z.string().min(1),
      titleAr: z.string().min(1),
      lessons: z.array(
        z.object({
          id: z.string().min(1),
          titleAr: z.string().min(1),
          bodyMd: z.string().min(1),
          objectives: z.array(z.string()),
          keyTermIds: z.array(z.string()),
          deviceIds: z.array(z.string()),
          deckIds: z.array(z.string()),
          questionSetIds: z.array(z.string()),
        }),
      ),
    }),
  ),
});

export const PackManifestSchema = z.object({
  id: z.string().min(1),
  titleAr: z.string().min(1),
  version: z.number().int().positive(),
  sizeBytes: z.number().int().nonnegative(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/i),
  contents: z.array(z.string()),
  minAppVersion: z.string().min(1),
  createdAt: z.string().datetime(),
});

export const AttributionEntrySchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  author: z.string().min(1),
  url: z.string().url(),
  license: LicenseSchema,
  notesAr: z.string().optional(),
  notesEn: z.string().optional(),
});

export const AttributionsFileSchema = z.object({
  attributions: z.array(AttributionEntrySchema),
});

export type Source = z.infer<typeof SourceSchema>;
export type ContentMeta = z.infer<typeof ContentMetaSchema>;
export type Card = z.infer<typeof CardSchema>;
export type Deck = z.infer<typeof DeckSchema>;
export type CardState = z.infer<typeof CardStateSchema>;
export type Term = z.infer<typeof TermSchema>;
export type Question = z.infer<typeof QuestionSchema>;
export type Device = z.infer<typeof DeviceSchema>;
export type Scenario = z.infer<typeof ScenarioSchema>;
export type Course = z.infer<typeof CourseSchema>;
export type PackManifest = z.infer<typeof PackManifestSchema>;
export type AttributionEntry = z.infer<typeof AttributionEntrySchema>;
