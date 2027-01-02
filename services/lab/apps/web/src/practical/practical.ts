/**
 * One view model for every practical on the shared bench. Two engines stand behind it (the
 * handbook models 1–20 and the data-driven definitions 21 onwards); both are reached only
 * through the engine adapter, and every command below becomes ordinary engine actions.
 */
import type { TFunction } from 'i18next';
import type { LocalText, TeachingDefinition } from '@vlab/contracts';
import handbook from '../../../../content/library/handbook-first20.v1.json';
import preparation from '../../../../content/library/handbook-preparation.v1.json';
import { definition as standardSolution } from '../engine/content';
import {
  handbookPractice,
  practicalCapabilities,
  teachingPractice,
  type PracticalCapability,
  type HandbookAction,
  type HandbookResult,
  type HandbookRun,
  type TeachingAction,
  type TeachingRun,
  type TeachingTrial,
} from '../engine/localAdapter';
import { COLOURS, mainVessel, type Appearance, type BenchSpec } from './benchModel';
import { handbookBench } from './handbookBench';

export type Translate = TFunction;

export interface Field {
  id: string;
  label: string;
  unit: string;
  options: readonly { value: string; label: string }[] | null;
  min?: number;
  max?: number;
  value: string | number | null;
  /** What the simulated instrument shows, or the right choice; null when there is none to give. */
  simulated: number | string | null;
  /** The student has to decide this: nothing is filled in, and help explains how to decide. */
  help?: string;
}
/** Something the engine found wrong with the finished work, and why it matters. */
export interface Mistake {
  text: string;
  why: string;
}
export interface ResultRow {
  label: string;
  value: string;
  working?: string;
}
export interface ResultBlock {
  observation: string | null;
  equation: string | null;
  rows: readonly ResultRow[];
  kinetics: (NonNullable<TeachingTrial['kinetics']> & { heading: string }) | null;
  /** Only for practicals whose engine checks the student's choices. */
  mistakes?: readonly Mistake[];
}
export interface TrialRecord {
  title: string;
  inputs: readonly ResultRow[];
  result: ResultBlock;
}
export interface StepView {
  id: string;
  title: string;
  instruction: string;
  toolId: string;
}
export interface Moment {
  step: number;
  steps: readonly StepView[];
  safety: boolean;
  recorded: boolean;
  completed: boolean;
  /** Choices for this trial (sample, test, settings), fixed once the work has started. */
  setup: readonly Field[];
  /** Values the current step needs. */
  fields: readonly Field[];
  result: ResultBlock | null;
  trials: readonly TrialRecord[];
  trialsNeeded: number;
  notes: string;
  bench: BenchSpec;
}
export type Command =
  | { type: 'safety' }
  | { type: 'set'; id: string; value: string | number }
  | { type: 'step'; stepId: string; toolId: string }
  | { type: 'record' }
  | { type: 'new_trial' }
  | { type: 'finish' }
  | { type: 'notes'; value: string };
export interface Outcome<R> {
  accepted: boolean;
  run: R;
  /** Locale key of the reason. */
  error: string | null;
}
export interface Practical<R = unknown, A = unknown> {
  key: string;
  number: number;
  title: string;
  unit: string;
  aims: readonly string[];
  background: string;
  materials: readonly string[];
  safety: readonly string[];
  prelab: readonly string[];
  postlab: readonly string[];
  limitation: string;
  equations: readonly string[];
  citations: readonly { text: string; url: string | null }[];
  notices: readonly string[];
  /** What the engine behind this practical supports and leaves out. */
  capability: PracticalCapability | undefined;
  create(): R;
  moment(run: R): Moment;
  actions(run: R, command: Command): readonly A[];
  apply(run: R, command: Command): Outcome<R>;
}
export type AnyPractical = Practical<never, never>;

const format = (value: number, locale: string) =>
  new Intl.NumberFormat(locale, { maximumSignificantDigits: 4 }).format(value);
const withUnit = (value: string, unit: string) => (unit ? `${value} ${unit}` : value);

function applyAll<R, A>(
  run: R,
  actions: readonly A[],
  dispatch: (run: R, action: A) => Outcome<R>,
): Outcome<R> {
  let state = run;
  for (const action of actions) {
    const next = dispatch(state, action);
    if (!next.accepted) return next;
    state = next.run;
  }
  return { accepted: true, run: state, error: null };
}

/* ---------- Experiments 1–20: bounded handbook models ---------- */

/** Dataset mode of 7 and 8 supplies its own temperatures, so the entry boxes are not needed. */
const READING_IDS = /^(initial_acid|initial_base|final_temperature|rise_[a-d])$/;

export function handbookPractical(
  number: number,
  t: Translate,
  locale: 'en' | 'si',
): Practical<HandbookRun, HandbookAction> | null {
  const model = handbookPractice.models.get(number);
  const entry = handbook.entries.find((e) => e.experimentNumber === number);
  const questions = preparation.entries.find((e) => e.experimentNumber === number);
  const own = standardSolution.experimentNumber === number ? standardSolution : null;
  if (!model || !entry || (!questions && !own)) return null;
  const choice = (value: string) => t(`labs.choice.${value}`, { defaultValue: value });
  const used = (id: string, run: HandbookRun['inputs']) =>
    !(run.data_mode === 'practice_dataset' && READING_IDS.test(id));
  const block = (result: HandbookResult): ResultBlock => ({
    observation: t(result.observation),
    equation: result.equation ?? null,
    rows: [
      ...(result.shape
        ? [
            { label: t('labs.shape'), value: t(`labs.shape.${result.shape}`) },
            { label: t('practical.lone_pairs'), value: String(result.lonePairs ?? 0) },
          ]
        : []),
      ...result.readings.map((r) => ({
        label: t(r.label),
        value: withUnit(format(r.value, locale), r.unit),
      })),
    ],
    kinetics: null,
    ...(result.mistakes
      ? {
          mistakes: result.mistakes.map((id) => ({
            text: t(`exp04.error.${id}.message`),
            why: t(`exp04.error.${id}.explanation`),
          })),
        }
      : {}),
  });
  const actions = (run: HandbookRun, command: Command): HandbookAction[] => {
    switch (command.type) {
      case 'safety':
        return run.safety ? [] : [{ type: 'safety', value: true }];
      case 'set':
        return [{ type: 'input', id: command.id, value: command.value }];
      case 'step':
        return [{ type: 'step', id: command.stepId }];
      case 'new_trial':
        return [{ type: 'next_trial' }];
      case 'notes':
        return [{ type: 'notes', value: command.value }];
      default:
        return [{ type: command.type }];
    }
  };
  const moment = (run: HandbookRun): Moment => {
    let preview: HandbookResult | null = run.result;
    if (!preview)
      try {
        preview = handbookPractice.preview(number, run.inputs);
      } catch {
        preview = null; // Values the engine refuses have no result to draw.
      }
    const bench = handbookBench(model, run, preview, t);
    const field = (c: (typeof model.controls)[number]): Field => ({
      id: c.id,
      label: t(c.labelKey),
      unit: c.unit ?? '',
      options: c.options?.map((value) => ({ value, label: choice(value) })) ?? null,
      ...(c.min === undefined ? {} : { min: c.min }),
      ...(c.max === undefined ? {} : { max: c.max }),
      value: run.inputs[c.id] === '' ? null : run.inputs[c.id]!,
      simulated: c.answer ?? (c.options || typeof c.initial !== 'number' ? null : c.initial),
      ...(c.answer === undefined ? {} : { help: t(`labs.help.${c.id}`) }),
    });
    const shown = model.controls.filter((c) => used(c.id, run.inputs));
    return {
      step: run.step,
      steps: model.steps.map((id, i) => ({
        id,
        title: t(`labs.action.${id}`),
        instruction: t([`labs.how.${number}.${id}`, `labs.how.${id}`]),
        toolId: bench.steps[i]!.toolId,
      })),
      safety: run.safety,
      recorded: run.recorded,
      completed: run.completed,
      setup: shown.filter((c) => !c.liveAt).map(field),
      fields: shown.filter((c) => c.liveAt?.includes(run.step)).map(field),
      result: run.result ? block(run.result) : null,
      trials: run.trials.map((trial, i) => ({
        title: t('labs.trial_number', { number: i + 1 }),
        inputs: model.controls
          .filter((c) => used(c.id, trial.inputs))
          .map((c) => ({
            label: t(c.labelKey),
            value: withUnit(choice(String(trial.inputs[c.id])), c.unit ?? ''),
          })),
        result: block(trial.result),
      })),
      trialsNeeded: [6, 14, 19, 20].includes(number) ? 3 : 1,
      notes: run.notes,
      bench,
    };
  };
  return {
    key: `handbook:${number}`,
    number,
    title: t(entry.titleKey),
    unit: t(entry.unitTitleKey),
    aims: own ? own.learningObjectives.slice(0, 3).map((o) => t(o.textKey)) : [t(entry.aimKey)],
    background: t(`labs.method.${number}`),
    materials: [],
    safety: [t(`labs.precaution.${number}`)],
    prelab: own
      ? own.preLabQuestions.map((q) => t(q.promptKey))
      : questions!.preLab.map((q) => q[locale]),
    postlab: own
      ? own.postLabQuestions.map((q) => t(q.promptKey))
      : questions!.postLab.map((q) => q[locale]),
    limitation: t(model.scopeKey),
    equations: [],
    citations: [
      {
        text: t('ui.source.citation', {
          title: t(handbook.documentTitleKey),
          pdf: `${entry.pdfPage}–${entry.pdfPageEnd}`,
          printed: `${entry.printedPage}–${entry.printedPageEnd}`,
        }),
        url: null,
      },
    ],
    capability: practicalCapabilities.of(number),
    notices: [7, 8].includes(number) ? [t('labs.synthetic_notice')] : [],
    create: () => handbookPractice.create(number),
    moment,
    actions,
    apply: (run, command) =>
      applyAll(run, actions(run, command), (state, action) => {
        const next = handbookPractice.dispatch(state, action, state.sequence);
        return {
          accepted: next.accepted,
          run: next.state,
          error: next.accepted ? null : `labs.error.${next.error}`,
        };
      }),
  };
}

/* ---------- Experiments 21 onwards, including practicals added from a PDF ---------- */

const appearanceOf = (
  look:
    | Pick<
        TeachingDefinition['outcomes'][number],
        'solutionColour' | 'precipitateColour' | 'visual'
      >
    | undefined
    | null,
): Appearance | null =>
  look
    ? {
        colour: COLOURS[look.solutionColour],
        second: look.precipitateColour ? COLOURS[look.precipitateColour] : null,
        visual: look.visual,
      }
    : null;

export function teachingPractical(
  d: TeachingDefinition,
  t: Translate,
  locale: 'en' | 'si',
): Practical<TeachingRun, TeachingAction> {
  const say = (text: LocalText) => text[locale];
  const actions = (run: TeachingRun, command: Command): TeachingAction[] => {
    switch (command.type) {
      case 'safety':
        return run.safety ? [] : [{ type: 'safety', value: true }];
      case 'set': {
        const [kind, rest = ''] = command.id.split(':');
        const number = Number(command.value);
        if (kind === 'sample')
          return [{ type: 'select', sampleId: String(command.value), testId: run.testId }];
        if (kind === 'test')
          return [{ type: 'select', sampleId: run.sampleId, testId: String(command.value) }];
        if (kind === 'temperature') return [{ type: 'temperature', value: number }];
        if (kind === 'time')
          return [{ type: 'measurement', concentration: Number(rest), time: number }];
        return [{ type: 'reading', id: rest, value: number }];
      }
      case 'step':
        return [{ type: 'step', stepId: command.stepId, apparatusId: command.toolId }];
      case 'notes':
        return [{ type: 'notes', value: command.value }];
      default:
        return [{ type: command.type }];
    }
  };
  const block = (
    trial: Pick<TeachingTrial, 'sampleId' | 'testId' | 'outcome' | 'kinetics' | 'results'>,
  ): ResultBlock => {
    const test = d.tests.find((x) => x.id === trial.testId)!;
    return {
      observation: trial.outcome ? say(trial.outcome.observation) : null,
      equation: d.equations?.length ? d.equations.join('\n') : null,
      rows: trial.results.map((r) => {
        const spec = d.results!.find((x) => x.id === r.id)!;
        return {
          label: say(spec.label),
          value: withUnit(format(r.value, locale), spec.unit),
          working: say(spec.working),
        };
      }),
      kinetics: trial.kinetics
        ? {
            ...trial.kinetics,
            heading: test.variedQuantity ? say(test.variedQuantity) : t('teaching.concentration'),
          }
        : null,
    };
  };
  const moment = (run: TeachingRun): Moment => {
    const p = teachingPractice.project(d, run);
    const next = p.nextStep;
    const times = teachingPractice.simulatedTimes(d, run.testId);
    const readings = teachingPractice.readings(d, run.testId);
    const fields: Field[] = [];
    const range = p.test.temperatureRangeC;
    if (range && next)
      fields.push({
        id: 'temperature',
        label: `${t('teaching.bath_temperature')} (${range[0]}–${range[1]} °C)`,
        unit: '°C',
        options: null,
        min: -20,
        max: 200,
        value: run.temperatureC,
        simulated: Math.round((range[0] + range[1]) / 2),
      });
    if (d.template === 'fixed_volume_kinetics' && next?.effect === 'measure')
      for (const c of teachingPractice.concentrations(d, run.testId))
        fields.push({
          id: `time:${c}`,
          label: t('practical.time_at', { value: format(c, locale) }),
          unit: 's',
          options: null,
          min: 0.01,
          value: run.measurements[String(c)] ?? null,
          simulated: times?.[String(c)] ?? null,
        });
    for (const reading of readings.filter((r) => r.stepId === next?.id))
      fields.push({
        id: `reading:${reading.id}`,
        label: say(reading.label),
        unit: reading.unit,
        options: null,
        min: reading.min,
        max: reading.max,
        value: run.readings[reading.id] ?? null,
        simulated: teachingPractice.simulatedReading(d, run, reading.id),
      });
    const items = d.apparatus.map((a) => ({ id: a.id, kind: a.kind, label: say(a.label) }));
    const steps = p.test.steps.map((s) => ({
      id: s.id,
      toolId: s.apparatusId,
      targetId: s.targetId ?? implicitTarget(d, s),
      effect: s.effect,
      appearance: appearanceOf(s.appearance),
    }));
    const outcome =
      d.outcomes.find((o) => o.sampleId === run.sampleId && o.testId === run.testId) ?? null;
    const kind = (k: string) => items.find((i) => i.kind === k)?.id;
    const settled = d.layout === 'titration' ? kind('conical_flask') : undefined;
    return {
      step: run.step,
      steps: p.test.steps.map((s) => ({
        id: s.id,
        title: say(s.title),
        instruction: say(s.instruction),
        toolId: s.apparatusId,
      })),
      safety: run.safety,
      recorded: run.recorded,
      completed: run.completed,
      setup: [
        ...(d.samples.length > 1
          ? [select('sample', t('teaching.sample'), d.samples, run.sampleId)]
          : []),
        ...(d.tests.length > 1 ? [select('test', t('teaching.test'), d.tests, run.testId)] : []),
      ],
      fields,
      result: p.finished
        ? block({
            sampleId: run.sampleId,
            testId: run.testId,
            outcome: p.outcome,
            kinetics: p.kinetics,
            results: p.results,
          })
        : null,
      trials: run.trials.map((trial, i) => ({
        title: t('labs.trial_number', { number: i + 1 }),
        inputs: [
          ...(d.samples.length > 1
            ? [{ label: t('teaching.sample'), value: named(d.samples, trial.sampleId) }]
            : []),
          ...(d.tests.length > 1
            ? [{ label: t('teaching.test'), value: named(d.tests, trial.testId) }]
            : []),
          ...(trial.temperatureC === null
            ? []
            : [
                {
                  label: t('teaching.bath_temperature'),
                  value: withUnit(format(trial.temperatureC, locale), '°C'),
                },
              ]),
          ...(d.readings ?? []).flatMap((r) =>
            trial.readings[r.id] === undefined
              ? []
              : [{ label: say(r.label), value: withUnit(format(trial.readings[r.id]!, locale), r.unit) }],
          ),
        ],
        result: block(trial),
      })),
      trialsNeeded: 1,
      notes: run.notes,
      bench: {
        items,
        steps,
        mainId: settled ?? mainVessel(items, steps),
        start: d.layout === 'titration' ? null : { colour: COLOURS[p.sample.colour], form: p.sample.form ?? 'solution' },
        outcome: appearanceOf(outcome),
        // A flame test is seen in the flame, not in a vessel.
        ...(outcome?.visual === 'flame' && outcome.precipitateColour
          ? { flameColour: COLOURS[outcome.precipitateColour] }
          : {}),
      },
    };
  };
  const named = (list: TeachingDefinition['samples'] | TeachingDefinition['tests'], id: string) =>
    say(list.find((x) => x.id === id)!.label);
  const select = (
    id: string,
    label: string,
    list: readonly { id: string; label: LocalText }[],
    value: string,
  ): Field => ({
    id,
    label,
    unit: '',
    options: list.map((x) => ({ value: x.id, label: say(x.label) })),
    value,
    simulated: null,
  });
  return {
    key: `${d.id}@${d.revision}`,
    number: d.experimentNumber,
    title: say(d.title),
    unit: say(d.unitTitle),
    aims: d.aims.map(say),
    background: say(d.background),
    materials: d.chemicals.map(say),
    safety: d.safety.map(say),
    prelab: d.preLab.map(say),
    postlab: d.postLab.map(say),
    limitation: say(d.limitations),
    equations: d.equations ?? [],
    citations: d.sources.map((s) => ({
      text: `${s.title}${s.pdfPages.length ? ` · ${t('teaching.pdf_pages', { pages: s.pdfPages.join(', ') })}` : ''}`,
      url: s.url,
    })),
    capability: practicalCapabilities.forTeaching(d),
    notices: d.readings?.length || d.tests.some((x) => x.simulatedTimesS) ? [t('practical.simulated_notice')] : [],
    create: () => teachingPractice.create(d),
    moment,
    actions,
    apply: (run, command) =>
      applyAll(run, actions(run, command), (state, action) => {
        const next = teachingPractice.dispatch(d, state, action, state.sequence);
        return {
          accepted: next.accepted,
          run: next.state,
          error: next.error ? `teaching.error.${next.error}` : null,
        };
      }),
  };
}

/** Older definitions name only the tool; the tool then acts on the reaction vessel. */
function implicitTarget(
  d: TeachingDefinition,
  step: TeachingDefinition['tests'][number]['steps'][number],
): string | null {
  const tool = d.apparatus.find((a) => a.id === step.apparatusId)!;
  if (!['dropper', 'glass_rod', 'water_bath', 'ice_bath', 'burner', 'reagent_bottle'].includes(tool.kind))
    return null;
  const vessel = d.apparatus.find((a) => a.kind === 'test_tube' || a.kind === 'conical_flask');
  return vessel && vessel.id !== tool.id ? vessel.id : null;
}
