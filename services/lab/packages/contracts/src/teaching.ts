import { z } from 'zod';
import register from '../../../content/library/instruments.v1.json';

/** Data-only local teaching templates. No scripts, expressions, remote assets or executable URLs. */
export const LocalTextSchema = z.strictObject({
  en: z.string().trim().min(1).max(3000),
  si: z.string().trim().min(1).max(3000),
});
const Identifier = z.string().regex(/^[a-z][a-z0-9_-]{0,63}$/);
export const ApparatusKindSchema = z.enum([
  'test_tube',
  'boiling_tube',
  'beaker',
  'conical_flask',
  'glass_rod',
  'dropper',
  'reagent_bottle',
  'water_bath',
  'ice_bath',
  'burner',
  'retort_stand',
  'delivery_tube',
  'gas_collector',
  'stopwatch',
  'burette',
  'pipette',
  'volumetric_flask',
  'measuring_cylinder',
  'thermometer',
  'funnel',
  'separating_funnel',
  'balance',
  'watch_glass',
  'round_flask',
  'condenser',
  'filter_flask',
  'power_supply',
  'electrode',
  'stoppered_bottle',
  'mortar',
  'marked_paper',
  'colour_chart',
  'calorimeter',
  'crucible',
  'evaporating_dish',
  'trough',
  'hot_plate',
  'filter_paper',
  'wash_bottle',
  'spatula',
  'weighing_boat',
  'gas_syringe',
  'barometer',
  'beam_balance',
  'weights',
  'ph_meter',
  'voltmeter',
  'test_strip',
  'wire_loop',
  'cobalt_glass',
  'stopper',
  'tripod',
  'clay_triangle',
  'tongs',
  'tube_holder',
  'white_tile',
  'cathode_tube',
  'induction_coil',
  'switch',
  'magnet',
  'metal_plate',
  'molecular_kit',
]);
export const TeachingColourSchema = z.enum([
  'clear',
  'white',
  'pale_blue',
  'deep_blue',
  'blue',
  'green',
  'pale_green',
  'pink',
  'pale_pink',
  'purple',
  'yellow',
  'orange',
  'red',
  'brown',
  'grey',
  'pale_yellow',
  'pale_orange',
  'blood_red',
  'pale_brown',
  'dark_brown',
  'blue_green',
  'black',
]);
/** What the observer sees besides the liquid colour. Drawn by both renderers. */
export const TeachingVisualSchema = z.enum([
  'none',
  'bubbles',
  'precipitate',
  'silver_mirror',
  'cloudy',
  'two_layers',
  'metal_coating',
  'coloured_gas',
  // Seen without a liquid: cathode ray tubes and flame tests.
  'glow',
  'shadow',
  'wheel_turns',
  'beam_bends',
  'flame',
]);
/** Physical actions. Each one has its own animation; none of them decides an outcome. */
export const TeachingEffectSchema = z.enum([
  'prepare',
  'add',
  'mix',
  'heat',
  'cool',
  'observe',
  'measure',
  'pour',
  'titrate',
  'weigh',
  'separate',
  'filter',
  'electrolyse',
  'distil',
  'switch_on',
  'switch_off',
  'place_near',
]);
export const TeachingSourceSchema = z.strictObject({
  title: z.string().trim().min(1).max(300),
  pdfPages: z.array(z.int().min(1).max(2000)).max(30),
  sha256: z
    .string()
    .regex(/^[0-9a-f]{64}$/)
    .nullable(),
  url: z
    .string()
    .url()
    .regex(/^https:\/\//)
    .nullable(),
});
const Step = z.strictObject({
  id: Identifier,
  title: LocalTextSchema,
  instruction: LocalTextSchema,
  apparatusId: Identifier,
  /** The apparatus acted on, when it is not the tool itself. Presentation only. */
  targetId: Identifier.optional(),
  effect: TeachingEffectSchema,
  appearance: z
    .strictObject({
      solutionColour: TeachingColourSchema,
      precipitateColour: TeachingColourSchema.nullable(),
      visual: TeachingVisualSchema,
      sourceIndexes: z.array(z.int().nonnegative()).min(1).max(12),
    })
    .optional(),
});
/** A value the student reads from an instrument at one step. */
const Reading = z.strictObject({
  id: Identifier,
  label: LocalTextSchema,
  unit: z.string().max(20),
  min: z.number(),
  max: z.number(),
  decimals: z.int().min(0).max(4),
  /** Steps that cannot be completed until the value is entered. */
  stepId: Identifier,
  apparatusId: Identifier,
  /**
   * What the simulated instrument shows, per sample (or one value for all). These are teaching
   * values: never an NIE measurement, and always labelled as simulated in the interface.
   */
  simulated: z
    .array(z.strictObject({ sampleId: Identifier.nullable(), value: z.number() }))
    .min(1)
    .max(12),
});
/**
 * A calculated quantity: factor × Π (scale × (reading − minus) + offset)^power.
 * Data only, so an uploaded practical can never run code.
 */
const CalculatedResult = z.strictObject({
  id: Identifier,
  label: LocalTextSchema,
  unit: z.string().max(20),
  factor: z.number(),
  terms: z
    .array(
      z.strictObject({
        readingId: Identifier,
        minusReadingId: Identifier.nullable(),
        scale: z.number(),
        offset: z.number(),
        power: z.int().min(-3).max(3),
      }),
    )
    .min(1)
    .max(6),
  /** The working, shown to the student beside the value. */
  working: LocalTextSchema,
  /** Samples this result applies to; null means every sample. */
  sampleIds: z.array(Identifier).min(1).max(12).nullable(),
});

export const TeachingDefinitionSchema = z.strictObject({
  schemaVersion: z.literal('1.0.0'),
  id: Identifier,
  revision: z.int().positive().max(100000),
  experimentNumber: z.int().min(1).max(99),
  title: LocalTextSchema,
  unitNumber: z.int().min(1).max(20),
  unitTitle: LocalTextSchema,
  template: z.enum(['reaction_comparison', 'fixed_volume_kinetics']),
  layout: z.enum([
    'test_tubes',
    'gas_collection',
    'ice_bath',
    'inverted_tube',
    'open_bench',
    'titration',
  ]),
  aims: z.array(LocalTextSchema).min(1).max(12),
  background: LocalTextSchema,
  limitations: LocalTextSchema,
  safety: z.array(LocalTextSchema).min(1).max(12),
  chemicals: z.array(LocalTextSchema).min(1).max(30),
  preLab: z.array(LocalTextSchema).min(1).max(12),
  postLab: z.array(LocalTextSchema).min(1).max(12),
  sources: z.array(TeachingSourceSchema).min(1).max(12),
  apparatus: z
    .array(
      z.strictObject({
        id: Identifier,
        kind: ApparatusKindSchema,
        label: LocalTextSchema,
        capacityCm3: z.number().positive().max(5000).nullable(),
      }),
    )
    .min(1)
    .max(16),
  samples: z
    .array(
      z.strictObject({
        id: Identifier,
        label: LocalTextSchema,
        colour: TeachingColourSchema,
        /** How the starting material is drawn; a solution when omitted. */
        form: z.enum(['solution', 'solid', 'metal', 'gas']).optional(),
      }),
    )
    .min(1)
    .max(12),
  tests: z
    .array(
      z.strictObject({
        id: Identifier,
        label: LocalTextSchema,
        steps: z.array(Step).min(2).max(16),
        temperatureRangeC: z
          .tuple([z.number().min(-20).max(200), z.number().min(-20).max(200)])
          .nullable(),
        /** Concentration series of this test, when it differs from the definition's own. */
        concentrationsMolDm3: z.array(z.number().positive().max(10)).min(3).max(8).optional(),
        /** What is varied in this test (kinetics), for table and graph headings. */
        variedQuantity: LocalTextSchema.optional(),
        /** Simulated stopwatch times in s, one per concentration; teaching values only. */
        simulatedTimesS: z.array(z.number().positive().max(100000)).min(3).max(8).optional(),
      }),
    )
    .min(1)
    .max(12),
  readings: z.array(Reading).max(12).optional(),
  results: z.array(CalculatedResult).max(12).optional(),
  equations: z.array(z.string().trim().min(1).max(300)).max(8).optional(),
  outcomes: z
    .array(
      z.strictObject({
        sampleId: Identifier,
        testId: Identifier,
        observation: LocalTextSchema,
        solutionColour: TeachingColourSchema,
        precipitateColour: TeachingColourSchema.nullable(),
        visual: TeachingVisualSchema,
        sourceIndexes: z.array(z.int().nonnegative()).min(1).max(12),
      }),
    )
    .max(144),
  concentrationsMolDm3: z.array(z.number().positive().max(10)).max(8),
  translationStatus: z.literal('draft'),
});
export type TeachingDefinition = z.infer<typeof TeachingDefinitionSchema>;
export type LocalText = z.infer<typeof LocalTextSchema>;
export type TeachingApparatusKind = z.infer<typeof ApparatusKindSchema>;
export type TeachingColour = z.infer<typeof TeachingColourSchema>;

export const TeachingRecordSchema = z.strictObject({
  id: z.string().regex(/^[0-9a-f]{32}$/),
  version: z.int().positive(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  definition: TeachingDefinitionSchema,
  status: z.enum(['staged', 'local_active']),
  review: z
    .strictObject({ reviewer: z.string().min(1).max(120), date: z.iso.datetime() })
    .nullable(),
});
export type TeachingRecord = z.infer<typeof TeachingRecordSchema>;
export const TeachingSaveSchema = z.strictObject({
  expectedVersion: z.int().positive().nullable(),
  definition: TeachingDefinitionSchema,
});
export const TeachingActivateSchema = z.strictObject({
  expectedVersion: z.int().positive(),
  reviewer: z.string().trim().min(1).max(120),
  reviewedSources: z.literal(true),
});
export const TeachingDeactivateSchema = z.strictObject({ expectedVersion: z.int().positive() });

/** The one register of what the bench can draw and what each instrument can do. */
export interface InstrumentEntry {
  kind: TeachingApparatusKind;
  name: LocalText;
  words: readonly string[];
  role: string;
  holdsLiquid: boolean;
  does: readonly string[];
}
export const INSTRUMENTS: ReadonlyMap<string, InstrumentEntry> = new Map(
  (register.instruments as readonly InstrumentEntry[]).map((i) => [i.kind, i]),
);
const VISUALS: ReadonlyMap<string, { needs: 'liquid' | readonly string[]; secondColour: boolean }> =
  new Map(
    register.visuals.map((v) => [
      v.visual,
      { needs: v.needs as 'liquid' | readonly string[], secondColour: v.secondColour },
    ]),
  );
/** `precipitateColour` is the solid, coating, upper layer, gas, glow or flame, whichever is shown. */
export const needsSecondColour = (visual: string) => VISUALS.get(visual)?.secondColour ?? false;
/** Whether an instrument can carry out a physical action at all. */
export const canDo = (kind: string, effect: string) =>
  register.anyInstrument.includes(effect) || (INSTRUMENTS.get(kind)?.does.includes(effect) ?? false);
/** Whether something on the bench can show this result: no silver mirror without a vessel. */
export const canShow = (kinds: readonly string[], visual: string) => {
  const needs = VISUALS.get(visual)?.needs;
  if (!needs) return true;
  return needs === 'liquid'
    ? kinds.some((k) => INSTRUMENTS.get(k)?.holdsLiquid || k === 'electrode')
    : kinds.some((k) => needs.includes(k));
};

/** Cross-field checks shared with the API validator; structural schema alone is insufficient. */
export function teachingIssues(d: TeachingDefinition): string[] {
  const issues: string[] = [];
  const unique = (items: readonly { id: string }[]) =>
    new Set(items.map((x) => x.id)).size === items.length;
  if (![d.apparatus, d.samples, d.tests].every(unique)) issues.push('duplicate_id');
  if (new Set(d.apparatus.map((a) => a.kind)).size !== d.apparatus.length)
    issues.push('duplicate_instrument_kind');
  const required =
    d.layout === 'gas_collection'
      ? ['boiling_tube', 'retort_stand', 'burner', 'delivery_tube', 'gas_collector', 'water_bath']
      : d.layout === 'ice_bath'
        ? ['ice_bath', 'test_tube']
        : d.layout === 'inverted_tube'
          ? ['gas_collector', 'beaker', 'stopwatch']
          : d.layout === 'titration'
            ? ['burette', 'conical_flask']
            : d.layout === 'open_bench'
              ? []
              : ['test_tube'];
  if (required.some((kind) => !d.apparatus.some((a) => a.kind === kind)))
    issues.push('layout_instruments');
  if (d.template === 'fixed_volume_kinetics' && !['inverted_tube', 'open_bench'].includes(d.layout))
    issues.push('kinetics_layout');
  for (const s of d.sources) if (!s.pdfPages.length && !s.url) issues.push('source_reference');
  for (const test of d.tests) {
    if (!unique(test.steps)) issues.push('duplicate_step');
    if (test.steps.some((s) => !d.apparatus.some((a) => a.id === s.apparatusId)))
      issues.push('unknown_apparatus');
    if (test.steps.some((s) => s.targetId && !d.apparatus.some((a) => a.id === s.targetId)))
      issues.push('unknown_apparatus');
    if (test.temperatureRangeC && test.temperatureRangeC[0] > test.temperatureRangeC[1])
      issues.push('temperature_range');
    for (const step of test.steps)
      if (step.appearance) {
        if (step.appearance.sourceIndexes.some((i) => !d.sources[i])) issues.push('outcome_source');
        if (needsSecondColour(step.appearance.visual) !== (step.appearance.precipitateColour !== null))
          issues.push('precipitate_appearance');
      }
  }
  const kinds = d.apparatus.map((a) => a.kind);
  const kindOf = new Map(d.apparatus.map((a) => [a.id, a.kind]));
  for (const test of d.tests)
    for (const step of test.steps) {
      const kind = kindOf.get(step.apparatusId);
      if (kind && !canDo(kind, step.effect)) issues.push('instrument_action');
      if (step.appearance && !canShow(kinds, step.appearance.visual)) issues.push('visual_instrument');
    }
  const seen = new Set<string>();
  for (const o of d.outcomes) {
    if (!canShow(kinds, o.visual)) issues.push('visual_instrument');
    if (needsSecondColour(o.visual) !== (o.precipitateColour !== null))
      issues.push('precipitate_appearance');
    const key = `${o.sampleId}/${o.testId}`;
    if (seen.has(key)) issues.push('duplicate_outcome');
    seen.add(key);
    if (!d.samples.some((s) => s.id === o.sampleId) || !d.tests.some((t) => t.id === o.testId))
      issues.push('unknown_selection');
    if (o.sourceIndexes.some((i) => !d.sources[i])) issues.push('outcome_source');
  }
  if (d.template === 'reaction_comparison') {
    if (d.concentrationsMolDm3.length) issues.push('unexpected_concentrations');
    for (const s of d.samples)
      for (const t of d.tests) if (!seen.has(`${s.id}/${t.id}`)) issues.push('missing_outcome');
  } else {
    const concentrations = new Set(d.concentrationsMolDm3);
    if (
      concentrations.size !== d.concentrationsMolDm3.length ||
      concentrations.size < 3 ||
      d.outcomes.length ||
      d.samples.length !== 1 ||
      (d.tests.length !== 1 && d.tests.some((t) => !t.concentrationsMolDm3)) ||
      d.tests.some((t) => {
        const series = t.concentrationsMolDm3 ?? d.concentrationsMolDm3;
        return (
          new Set(series).size !== series.length ||
          (t.simulatedTimesS !== undefined && t.simulatedTimesS.length !== series.length)
        );
      })
    )
      issues.push('kinetics_configuration');
  }
  const readings = d.readings ?? [];
  const results = d.results ?? [];
  if (!unique(readings) || !unique(results)) issues.push('duplicate_id');
  for (const reading of readings)
    if (
      reading.min >= reading.max ||
      !d.apparatus.some((a) => a.id === reading.apparatusId) ||
      !d.tests.some((t) => t.steps.some((s) => s.id === reading.stepId)) ||
      reading.simulated.some(
        (v) =>
          v.value < reading.min ||
          v.value > reading.max ||
          (v.sampleId !== null && !d.samples.some((s) => s.id === v.sampleId)),
      ) ||
      // Every sample needs a value, or the simulated instrument would be blank for it.
      d.samples.some(
        (s) => !reading.simulated.some((v) => v.sampleId === null || v.sampleId === s.id),
      )
    )
      issues.push('reading');
  for (const result of results)
    if (
      result.terms.some(
        (term) =>
          !readings.some((x) => x.id === term.readingId) ||
          (term.minusReadingId !== null && !readings.some((x) => x.id === term.minusReadingId)),
      ) ||
      result.sampleIds?.some((id) => !d.samples.some((s) => s.id === id))
    )
      issues.push('result');
  return [...new Set(issues)];
}
