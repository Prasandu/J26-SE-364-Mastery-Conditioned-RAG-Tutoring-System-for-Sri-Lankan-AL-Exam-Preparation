import { z } from 'zod';
import { TeachingDefinitionSchema } from './teaching';

/** Adding practicals from a PDF: document, preview with evidence, and the few open questions. */
const Id = z.string().regex(/^[0-9a-f]{32}$/);

export const PracticalDocumentSchema = z.strictObject({
  id: Id,
  name: z.string().min(1).max(200),
  pageCount: z.int().positive(),
  practicals: z
    .array(
      z.strictObject({
        index: z.int().nonnegative(),
        title: z.string().min(1).max(300),
        pages: z.tuple([z.int().positive(), z.int().positive()]),
        /** The library number when this practical is already there. */
        libraryNumber: z.int().positive().nullable(),
      }),
    )
    .max(200),
  /** AI services that can read a practical from this document, in the order they are tried. */
  readers: z.array(z.string().max(40)).max(4),
});
export type PracticalDocument = z.infer<typeof PracticalDocumentSchema>;

export const PracticalQuestionSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]{1,60}$/),
  kind: z.enum(['observation', 'step', 'unit', 'instrument']),
  /** What the question is about, for example the sample and test. */
  about: z.string().max(600),
  page: z.int().positive().nullable(),
  /** Why it is asked; `detail` holds the words or the reference the reason is based on. */
  reason: z
    .strictObject({
      code: z.enum([
        'not_in_pdf',
        'not_printed',
        'instrument_unknown',
        'instrument_mismatch',
        'action_impossible',
        'looks_differ',
        'reference_differs',
        'second_reader',
      ]),
      detail: z.string().max(600),
    })
    .nullable(),
  fields: z
    .array(
      z.strictObject({
        name: z.enum(['text', 'colour', 'solid', 'visual', 'keep', 'number', 'kind', 'target']),
        value: z.string().max(3000),
        options: z.array(z.string().max(60)).max(80).nullable(),
      }),
    )
    .min(1)
    .max(6),
});
export type PracticalQuestion = z.infer<typeof PracticalQuestionSchema>;

/** One line of the validation report shown with every preview. */
export const PracticalCheckSchema = z.strictObject({
  code: z.enum([
    'instruments',
    'equipment_list',
    'instrument_corrected',
    'action_corrected',
    'not_drawn',
    'added_for_step',
    'observations',
    'reference',
    'no_reference',
    'second_reader',
    'no_second_reader',
  ]),
  /** ok: passed. fixed: corrected from the document. note: worth knowing; nothing is blocked. */
  status: z.enum(['ok', 'fixed', 'note']),
  detail: z.string().max(900),
});
export type PracticalCheck = z.infer<typeof PracticalCheckSchema>;

export const PracticalPreviewSchema = z.strictObject({
  documentId: Id,
  index: z.int().nonnegative(),
  definition: TeachingDefinitionSchema,
  questions: z.array(PracticalQuestionSchema).max(200),
  evidence: z
    .array(
      z.strictObject({
        about: z.string().max(600),
        quote: z.string().max(1000).nullable(),
        page: z.int().positive().nullable(),
        /** document: the words are on that page. reference: not printed, but a named outside source
         * says the same. ai: two AI services agreed. teacher: answered here. */
        basis: z.enum(['document', 'reference', 'ai', 'teacher']),
      }),
    )
    .max(400),
  /** Who read the practical; empty when it was read without AI. */
  readers: z.array(z.string().max(40)).max(4),
  sinhala: z.enum(['translated', 'partly', 'english']),
  checks: z.array(PracticalCheckSchema).max(60),
  /** The practical the library already has on this subject, when there is one. */
  sameAs: z.strictObject({ number: z.int().positive(), title: z.string().min(1).max(300) }).nullable(),
});
export type PracticalPreview = z.infer<typeof PracticalPreviewSchema>;

export const PracticalReadRequestSchema = z.strictObject({
  documentId: Id,
  index: z.int().nonnegative().max(199),
  /** Answers by question id and field name; null reads the practical from the document. */
  answers: z
    .record(z.string().max(60), z.record(z.string().max(20), z.string().max(3000)))
    .nullable(),
});
export type PracticalAnswers = NonNullable<z.infer<typeof PracticalReadRequestSchema>['answers']>;
export const PracticalAddRequestSchema = z.strictObject({
  documentId: Id,
  index: z.int().nonnegative().max(199),
});
export const KnowledgeDocumentRequestSchema = z.strictObject({ documentId: Id });
/** Practicals added to the library, as students receive them. */
export const PublishedPracticalsSchema = z.array(TeachingDefinitionSchema).max(60);
