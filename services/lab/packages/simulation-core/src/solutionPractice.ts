/**
 * Experiment 4 on the shared bench. The student makes a few choices; this turns them into the
 * ordinary actions of the standard-solution engine and reads the result back. No chemistry is
 * decided here: masses, volumes, concentration and every mistake come from that engine.
 */
import type { Action, ErrorCode, SimulationState, WaterSource } from '@vlab/contracts';
import { boundNumber, type SimulationContext } from './context';
import { createInitialState, transition } from './engine';
import type {
  HandbookInputs,
  HandbookKit,
  HandbookModel,
  HandbookReading,
  HandbookResult,
} from './handbookLab';
import {
  achievedConcentration,
  soluteMolarMass,
  targetConcentration,
  targetMassG,
  targetVolumeCm3,
  toCm3,
  transferredMassG,
} from './lab';
import { canonicalAction } from './procedure';
import { roundToResolution } from './quantities';

const STEPS = [
  'weigh_watch_glass',
  'weigh_solid',
  'place_funnel',
  'transfer_solid',
  'rinse_glassware',
  'add_some_water',
  'swirl_dissolve',
  'fill_near_mark',
  'adjust_to_mark',
  'mix_solution',
  'label_flask',
] as const;
type Step = (typeof STEPS)[number];
/** The eye-level error and the mass of the watch glass are drawn from this seed every time. */
const SEED = 4;
/** Only compared with itself: the date written on the label is the date the work started. */
const TODAY = '2026-01-01';
/** A wrong total on the sliders is the same mistake as a wrong mass; it is reported once. */
const REPORTED_ONCE: readonly ErrorCode[] = ['SLIDER_SETTING_INCORRECT'];

const capacitiesOf = (ctx: SimulationContext) =>
  ctx.definition.apparatus
    .flatMap((a) => (a.kind === 'volumetric_flask' && a.capacity ? [toCm3(a.capacity.quantity)] : []))
    .sort((a, b) => a - b);

export function solutionModel(ctx: SimulationContext): HandbookModel {
  const at = (step: Step) => [STEPS.indexOf(step)];
  const mixings = boundNumber(ctx, 'requiredInversions');
  const choose = (step: Step, id: string, options: readonly string[], answer: string) => ({
    id,
    labelKey: `labs.input.${id}`,
    options,
    initial: '',
    answer,
    liveAt: at(step),
  });
  return {
    number: ctx.definition.experimentNumber,
    version: '1.0.0',
    graphic: 'tube',
    controls: [
      {
        id: 'solute_mass',
        labelKey: 'labs.input.solute_mass',
        unit: 'g',
        min: 0.1,
        max: 100,
        initial: '',
        answer: targetMassG(ctx.definition),
        liveAt: at('weigh_solid'),
      },
      {
        ...choose(
          'place_funnel',
          'flask',
          capacitiesOf(ctx).map(String),
          String(targetVolumeCm3(ctx.definition)),
        ),
        unit: 'cm³',
      },
      choose('rinse_glassware', 'rinse', ['rinse_none', 'rinse_both'], 'rinse_both'),
      choose('add_some_water', 'water', ['tap', 'distilled'], 'distilled'),
      choose('adjust_to_mark', 'eye', ['eye_above', 'eye_level', 'eye_below'], 'eye_level'),
      choose(
        'mix_solution',
        'inversions',
        [1, Math.ceil(mixings / 2), mixings].map(String),
        String(mixings),
      ),
      choose('label_flask', 'label_name', ['NaHCO3', 'Na2CO3', 'NaCl'], 'Na2CO3'),
      {
        id: 'label_concentration',
        labelKey: 'labs.input.label_concentration',
        unit: 'mol dm⁻³',
        min: 0.001,
        max: 20,
        initial: '',
        answer: targetConcentration(ctx.definition).value,
        liveAt: at('label_flask'),
      },
    ],
    steps: STEPS,
    handbookPages: [29, 30],
    resourcePages: [123, 124, 125],
    scopeKey: 'labs.scope.solution',
  };
}

/** The engine's state once the whole procedure has been carried out with these choices. */
export function runSolution(ctx: SimulationContext, chosen: HandbookInputs): SimulationState {
  const model = solutionModel(ctx);
  // A choice the student has not reached yet is taken as the right one.
  const pick = (id: string) => {
    const value = chosen[id];
    return value === undefined || value === ''
      ? model.controls.find((c) => c.id === id)!.answer!
      : value;
  };
  const def = ctx.definition;
  const flask = def.apparatus.find(
    (a) => a.kind === 'volumetric_flask' && a.capacity && toCm3(a.capacity.quantity) === Number(pick('flask')),
  );
  if (!flask) throw new Error('Unknown flask');
  const mass = Number(pick('solute_mass'));
  if (!(mass > 0)) throw new Error('Mass must be positive');
  const source: WaterSource = pick('water') === 'tap' ? 'tap' : 'distilled';
  const eyeLevel = pick('eye') === 'eye_above' ? 'above' : pick('eye') === 'eye_below' ? 'below' : 'level';

  let state = createInitialState(
    { sessionId: 'practice', mode: 'manual', guidanceLevel: null, seed: SEED, startedOn: TODAY },
    ctx,
  );
  const act = (action: Action) => {
    const next = transition(
      state,
      { actor: 'student', action, acknowledgedSafetyWarning: false, elapsedMs: 0 },
      ctx,
    );
    const event = next.events.at(-1);
    if (event && !event.accepted) throw new Error(`Refused: ${action.type}`);
    state = next.state;
  };
  const usual = (id: (typeof def.procedure)[number]['stepId']) =>
    act(canonicalAction(def.procedure.find((s) => s.stepId === id)!, state, ctx));
  const water = (upTo: number) => {
    const value = upTo - state.lab.flask.liquidVolume.value;
    if (value > 0) act({ type: 'add_water', volume: { value, unit: 'cm3' }, source });
  };
  const glassware = def.apparatus.filter((a) => a.role === 'required' && a.kind !== 'volumetric_flask');

  usual('confirm_safety');
  act({ type: 'select_apparatus', apparatusIds: [...glassware.map((a) => a.id), flask.id] });
  act({
    type: 'clean_glassware',
    apparatusIds: [...glassware.filter((a) => a.requiresCleaning).map((a) => a.id), flask.id],
  });
  usual('weigh_watch_glass');
  const reading = state.lab.balance.watchGlassReading!.value;
  act({
    type: 'set_balance_sliders',
    mass: {
      value: roundToResolution(reading + mass, boundNumber(ctx, 'balanceResolution')),
      unit: 'g',
    },
  });
  act({ type: 'add_solid', mass: { value: mass, unit: 'g' }, handContact: false });
  usual('place_funnel');
  usual('transfer_solid');
  if (pick('rinse') === 'rinse_both') {
    usual('rinse_watch_glass');
    usual('rinse_funnel');
  }
  usual('remove_funnel');
  const capacity = state.lab.flask.capacity!.value;
  water(Math.min(boundNumber(ctx, 'demoDissolutionWater'), capacity / 2));
  usual('stopper_for_dissolution');
  usual('dissolve_solute');
  usual('unstopper_for_make_up');
  water(capacity - boundNumber(ctx, 'demoDropwiseMargin'));
  act({ type: 'adjust_to_mark', source, eyeLevel });
  usual('stopper_for_mixing');
  act({ type: 'mix_solution', inversions: Number(pick('inversions')), grip: 'neck' });
  act({
    type: 'apply_label',
    solutionName: String(pick('label_name')),
    concentration: { value: Number(pick('label_concentration')), unit: 'mol dm-3' },
    preparationDate: TODAY,
  });
  act({ type: 'submit_experiment' });
  return state;
}

export function calculateSolution(ctx: SimulationContext, inputs: HandbookInputs): HandbookResult {
  const { lab } = runSolution(ctx, inputs);
  const mistakes = [...new Set(lab.recordedErrors)].filter((code) => !REPORTED_ONCE.includes(code));
  const mass = transferredMassG(lab);
  const target = targetConcentration(ctx.definition).value;
  const made = achievedConcentration(lab, ctx.definition).value?.value ?? null;
  const reading = (label: string, value: number, unit: string): HandbookReading => ({
    label: `labs.reading.${label}`,
    value,
    unit,
  });
  return {
    observation: `labs.observation.${mistakes.length ? 'solution_mistakes' : 'solution_ready'}`,
    colour: '#cfeaf6',
    readings: [
      reading('watch_glass', lab.balance.watchGlassReading!.value, 'g'),
      reading('balance_total', lab.balance.sliderSetting!.value, 'g'),
      reading('solute_in_flask', mass, 'g'),
      reading('solute_amount', mass / soluteMolarMass(ctx.definition).value, 'mol'),
      reading('solution_volume', lab.flask.finalVolume!.value, 'cm³'),
      ...(made === null
        ? []
        : [
            reading('solution_concentration', made, 'mol dm⁻³'),
            reading('concentration_error', ((made - target) / target) * 100, '%'),
          ]),
    ],
    mistakes: mistakes.map((code) => code.toLowerCase()),
  };
}

/** Experiment 4 for `transitionHandbook`: same steps, choices, trials and notes as the others. */
export const solutionKit = (ctx: SimulationContext): HandbookKit => {
  const model = solutionModel(ctx);
  return { model, calculate: (inputs) => calculateSolution(ctx, inputs) };
};
