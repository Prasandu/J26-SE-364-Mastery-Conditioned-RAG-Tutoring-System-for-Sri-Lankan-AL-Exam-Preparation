/**
 * The open bench: a vessel, whatever the student puts in it, and what follows from that.
 * `actVessel` is a pure function of the state and the action. Replaying the same actions gives
 * the same result, and nothing in it is random, timed or decided by a language model.
 */
import {
  BUBBLED, COMPLEXES, ESCAPE, FE3_E0, GASES, INDICATORS, INERT, METALS, NOT_MODELLED, ONE_WAY, REACTION_SOURCES, REAGENTS, ROASTS, SOLIDS, SPECIES, STARCH,
  type Amounts, type ColourWord, type GasId, type IndicatorId, type OneWay, type Reagent, type SourceId,
} from './data';
import { molarMass, parseFormula, prettyFormula } from './formula';
import { addTo, balance, speciate, type Solution, type Totals } from './solve';

export type VesselKind = 'test_tube' | 'boiling_tube' | 'conical_flask' | 'beaker';
/** cm3 that can safely be held; a little below the brim. */
export const CAPACITY: Readonly<Record<VesselKind, number>> = { test_tube: 20, boiling_tube: 40, conical_flask: 200, beaker: 200 };
export const ROOM_TEMPERATURE = 25;
export type HeatLevel = 'ice' | 'room' | 'warm' | 'boil' | 'roast';
const HEAT: Readonly<Record<HeatLevel, number>> = { ice: 2, room: ROOM_TEMPERATURE, warm: 60, boil: 100, roast: 950 };
export type GasTest = 'red_litmus' | 'blue_litmus' | 'burning_splint' | 'glowing_splint' | 'limewater' | 'hcl_rod';
export const GAS_TESTS: readonly GasTest[] = ['red_litmus', 'blue_litmus', 'burning_splint', 'glowing_splint', 'limewater', 'hcl_rod'];
export const BUBBLE_GASES = ['CO2', 'SO2', 'C2H4'] as const;
export type BubbleGas = (typeof BUBBLE_GASES)[number];

export type VesselAction =
  /** cm3 of a solution, g of a solid, or drops of an indicator. */
  | { type: 'add'; reagent: string; amount: number; strength?: number }
  | { type: 'heat'; to: HeatLevel }
  | { type: 'bubble'; gas: BubbleGas }
  | { type: 'test'; test: GasTest }
  | { type: 'filter' };
export type VesselError = 'reactions.error.amount' | 'reactions.error.full' | 'reactions.error.unknown' | 'reactions.error.danger_metal' | 'reactions.error.much_metal' | 'reactions.error.empty' | 'reactions.error.roast_wet' | 'reactions.error.roast_nothing' | 'reactions.error.long';

export interface SolidNow { id: string; formula: string; mmol: number; grams: number; colour: string; word: ColourWord; form: 'powder' | 'metal' | 'crystals' | 'precipitate' }
export type Sight =
  | { kind: 'precipitate' | 'dissolves' | 'settles'; formula: string; word: ColourWord; brief?: boolean }
  | { kind: 'colour'; from: string; to: string }
  | { kind: 'gas'; gas: GasId; vigour: 'gentle' | 'brisk' | 'violent' }
  | { kind: 'coating'; formula: string; word: ColourWord }
  | { kind: 'metal_used' | 'metal_left'; formula: string }
  | { kind: 'mirror' | 'cloudy_sulfur' | 'blue_black' | 'violet' | 'none' | 'stays_clear' | 'organic_violet' | 'organic_orange' }
  | { kind: 'warmer' | 'cooler'; by: number }
  | { kind: 'test'; test: GasTest; result: 'blue' | 'red' | 'bleached' | 'pop' | 'relights' | 'goes_out' | 'milky' | 'clear_again' | 'fumes' | 'nothing' };
export interface Equation { text: string; kind: 'precipitation' | 'complex' | 'acid_base' | 'redox' | 'gas' | 'decomposition'; source: SourceId }
export interface Look {
  /** 0 to 1 of the vessel. */
  level: number;
  colour: string;
  /** 0 clear like water, 1 cannot be seen through. */
  depth: number;
  cloud: { colour: string; amount: number } | null;
  /** Settled solid, as a share of the vessel. */
  bed: { colour: string; amount: number } | null;
  metal: { colour: string; left: number } | null;
  coating: string | null;
  mirror: boolean;
  gas: string | null;
  /** 0 still, 1 violent. */
  fizz: number;
  organic: string | null;
  /** Share of the liquid that is the organic layer. */
  organicShare: number;
  boiling: boolean;
}
export interface VesselState {
  kind: VesselKind;
  volume: number;
  organic: number;
  temperature: number;
  dissolved: Totals;
  solids: Record<string, number>;
  /** Metals and products that do not redissolve, mmol. */
  inert: Record<string, number>;
  /** mmol of metal put in, to show how much is left. */
  metalStart: number;
  coating: string | null;
  mirror: boolean;
  indicators: Partial<Record<IndicatorId, number>>;
  /** Gas standing above the mixture since the last change. */
  gases: Partial<Record<GasId, number>>;
}
export interface VesselOutcome {
  state: VesselState;
  error: VesselError | null;
  /** How it looked after each portion; the last one is how it looks now. */
  looks: readonly Look[];
  sights: readonly Sight[];
  equations: readonly Equation[];
  /** Which reactant ran out and which is left over. */
  limiting: readonly { used: string; left: string }[];
  /** Formulas that react together in a way this model does not work out. */
  notModelled: readonly (readonly string[])[];
  warnings: readonly ('fume_cupboard' | 'flammable_gas' | 'hot' | 'violent')[];
  /** Temperature change caused by the reaction; null when the data needed is not published in our sources. */
  heat: number | null;
  ph: number | null;
}

export const emptyVessel = (kind: VesselKind): VesselState => ({
  kind, volume: 0, organic: 0, temperature: ROOM_TEMPERATURE, dissolved: {}, solids: {}, inert: {}, metalStart: 0, coating: null, mirror: false, indicators: {}, gases: {},
});
export const reagentById = new Map(REAGENTS.map((x) => [x.id, x]));
const METAL_IDS = new Set(METALS.map((m) => m.metal).concat('Na', 'K', 'Ca'));
const solidById = new Map(SOLIDS.map((s) => [s.id, s]));
const isGas = (id: string): id is GasId => id in GASES;

/** Components of a species, whether it is dissolved, water or untracked. */
const made = (id: string): Amounts => SPECIES[id]?.of ?? {};
const componentsOf = (gives: Amounts) => {
  const out: Totals = {};
  for (const [id, n] of Object.entries(gives)) addTo(out, made(id), n);
  return out;
};
export const contentsOf = (reagent: Reagent, strength: number): Totals => {
  const out = Object.fromEntries(Object.entries(componentsOf(reagent.gives)).map(([id, n]) => [id, n * strength]));
  if (reagent.acid) {
    out['H+'] = (out['H+'] ?? 0) + reagent.acid;
    out['Cl-'] = (out['Cl-'] ?? 0) + reagent.acid;
  }
  return out;
};

/* ---------- equations ---------- */

const phase = (id: string) => (id === 'H2O' ? '(l)' : isGas(id) && id !== 'NH3' ? '(g)' : id in INERT || solidById.has(id) ? '(s)' : id === 'C2H4' ? '(g)' : '(aq)');
const side = (of: Amounts) =>
  Object.entries(of).filter(([, n]) => n > 0).map(([id, n]) => `${n === 1 ? '' : n}${prettyFormula(id)}${phase(id)}`).join(' + ');
export const equationText = (from: Amounts, to: Amounts, arrow = '→') => `${side(from)} ${arrow} ${side(to)}`;
/** Atoms and charge on both sides; used by the tests to prove every rule is balanced. */
export const imbalance = (from: Amounts, to: Amounts): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const [of, sign] of [[from, 1], [to, -1]] as const)
    for (const [id, n] of Object.entries(of)) {
      const { atoms, charge } = parseFormula(id);
      for (const [element, count] of Object.entries(atoms)) out[element] = (out[element] ?? 0) + sign * n * count;
      out.charge = (out.charge ?? 0) + sign * n * charge;
    }
  return Object.fromEntries(Object.entries(out).filter(([, n]) => Math.abs(n) > 1e-9));
};
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** Every metal displacement the electrode potentials allow, balanced. */
export const DISPLACEMENTS: readonly OneWay[] = METALS.filter((m) => m.metal !== 'Al').flatMap((m) =>
  [...METALS].reverse().filter((n) => n.e0 > m.e0 + 0.1).map((n): OneWay => {
    const d = gcd(m.z, n.z);
    return { id: `${m.metal}_${n.ion}`, from: { [m.metal]: n.z / d, [n.ion]: m.z / d }, to: { [m.ion]: n.z / d, [n.metal]: m.z / d }, source: 'e0' };
  }),
);
export const METAL_ACID: readonly OneWay[] = METALS.filter((m) => m.e0 < -0.2).map((m) => {
  const d = gcd(m.z, 2);
  return { id: `${m.metal}_acid`, from: { [m.metal]: 2 / d, 'H+': (2 * m.z) / d }, to: { [m.ion]: 2 / d, H2: m.z / d }, phMax: 4.5, source: 'e0' as const };
});
export const METAL_IRON: readonly OneWay[] = METALS.filter((m) => m.e0 < FE3_E0 - 0.1 && m.metal !== 'Al').map((m) =>
  m.metal === 'Fe'
    ? { id: 'Fe_iron3', from: { Fe: 1, 'Fe^3+': 2 }, to: { 'Fe^2+': 3 }, source: 'e0' as const }
    : { id: `${m.metal}_iron3`, from: { [m.metal]: 1, 'Fe^3+': m.z }, to: { [m.ion]: 1, 'Fe^2+': m.z }, source: 'e0' as const },
);
const ALL_ONE_WAY = [...ONE_WAY, ...METAL_IRON, ...DISPLACEMENTS, ...METAL_ACID];

/* ---------- colour ---------- */

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const hex = (parts: readonly number[]) => `#${parts.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('')}`;
export const WATER_COLOUR = '#d4ecf7';
const COMPLEX_BY_ID = new Map(COMPLEXES.map((x) => [x.id, x]));

const indicatorColour = (id: IndicatorId, ph: number) => {
  const { stops } = INDICATORS[id];
  if (ph <= stops[0]![0]) return stops[0]![1];
  for (let i = 1; i < stops.length; i++) {
    const [a, from] = stops[i - 1]!;
    const [b, to] = stops[i]!;
    if (ph <= b) {
      const t = (ph - a) / (b - a);
      const end = rgb(to);
      return hex(rgb(from).map((v, k) => v + (end[k]! - v) * t));
    }
  }
  return stops.at(-1)![1];
};

/** Light through the mixture: each coloured substance takes its share, as in Beer's law. */
function liquidColour(state: VesselState, solution: Solution) {
  const through = [1, 1, 1];
  const absorb = (colour: string, strength: number) => {
    // Twice as much colour looks less than twice as deep, and never quite black.
    const power = 1.9 * (1 - Math.exp(-strength / 1.4));
    rgb(colour).forEach((v, i) => (through[i]! *= Math.max(0.03, v) ** power));
  };
  const chloride = (state.dissolved['Cl-'] ?? 0) + (state.dissolved['SO4^2-'] ?? 0) > 0;
  const oil = state.organic > 0;
  for (const [id, c] of Object.entries(solution.conc)) {
    const s = COMPLEX_BY_ID.get(id) ?? SPECIES[id];
    if (!s?.colour || c < 1e-7) continue;
    if (oil && (id === 'I2' || id === 'Br2')) continue;
    // Chromium(III) is violet with water alone and green once chloride or sulfate is attached.
    absorb(id === 'Cr^3+' && chloride ? '#4f9a6c' : s.colour, c / s.at!);
  }
  const i2 = solution.conc.I2 ?? 0;
  const blue = Boolean(state.dissolved.starch) && i2 > 1e-6 && !oil;
  if (blue) absorb(STARCH.colour, i2 / STARCH.at);
  for (const [id, drops] of Object.entries(state.indicators)) absorb(indicatorColour(id as IndicatorId, solution.ph), Math.min(1.5, (drops / Math.max(3, state.volume)) * 3.4));
  const water = rgb(WATER_COLOUR);
  const colour = hex(through.map((v, i) => v * water[i]!));
  const depth = 1 - Math.min(...through);
  return { colour, depth, blue };
}
const apart = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]!));

/* ---------- state helpers ---------- */

const gramsOf = (formula: string, mmol: number) => (mmol * molarMass(formula)) / 1000;
/** mmol in 20 cm3 that makes a mixture look quite full of solid. */
const SEEN = 0.02;
/** mmol per cm3 below which a solid is too little to notice. */
const TRACE = 3e-4;

export function solidsIn(state: VesselState): SolidNow[] {
  const out: SolidNow[] = [];
  for (const [id, mmol] of Object.entries(state.solids)) {
    const s = solidById.get(id)!;
    if (mmol > TRACE * state.volume) out.push({ id, formula: prettyFormula(id), mmol, grams: gramsOf(id, mmol), colour: s.colour, word: s.word, form: state.volume ? 'precipitate' : 'powder' });
  }
  for (const [id, mmol] of Object.entries(state.inert)) {
    const s = INERT[id]!;
    if (mmol > 1e-6) out.push({ id, formula: prettyFormula(id), mmol, grams: gramsOf(id, mmol), colour: s.colour, word: s.word, form: s.form });
  }
  return out;
}

const blendSolids = (list: readonly { colour: string; grams: number }[]) => {
  const all = list.reduce((sum, s) => sum + s.grams, 0);
  const mix = [0, 0, 0];
  for (const s of list) rgb(s.colour).forEach((v, i) => (mix[i]! += (v * s.grams) / all));
  return hex(mix);
};

function lookOf(state: VesselState, solution: Solution, fizz: number): Look {
  const { colour, depth } = liquidColour(state, solution);
  const solids = solidsIn(state);
  const loose = solids.filter((s) => s.form !== 'metal' && !(s.id === 'Ag' && state.mirror));
  const metals = solids.filter((s) => s.form === 'metal' && s.id !== state.coating && !(s.id === 'Ag' && state.mirror));
  const capacity = CAPACITY[state.kind];
  const grams = loose.reduce((sum, s) => sum + s.grams, 0);
  const wet = Math.max(1, state.volume);
  const gas = Object.entries(state.gases).find(([id, n]) => n! > 1e-3 && GASES[id as GasId].colour);
  const c = (id: string) => state.dissolved[id] ?? 0;
  return {
    level: Math.min(1, (state.volume + state.organic) / capacity),
    colour,
    depth,
    cloud: loose.length && state.volume ? { colour: blendSolids(loose), amount: Math.min(1, (grams / wet) * 220) } : null,
    bed: loose.length ? { colour: blendSolids(loose), amount: Math.min(0.5, (grams / capacity) * 9 + 0.02) } : null,
    metal: metals.length ? { colour: metals[0]!.colour, left: Math.min(1, metals.reduce((sum, m) => sum + m.mmol, 0) / Math.max(1e-9, state.metalStart)) } : null,
    coating: state.coating ? INERT[state.coating]!.colour : null,
    mirror: state.mirror,
    gas: gas ? GASES[gas[0] as GasId].colour : null,
    fizz,
    organic: state.organic ? (c('I2') > 1e-4 ? '#8a3fa8' : c('Br2') > 1e-4 ? '#e88a2f' : '#e9eef0') : null,
    organicShare: state.organic ? state.organic / (state.organic + state.volume) : 0,
    boiling: state.temperature >= 100 && state.volume > 0,
  };
}

/* ---------- heat ---------- */

/** Total enthalpy of what is present, kJ per mol × mmol = J. Also lists the species with no published value. */
function enthalpy(state: VesselState, solution: Solution, gone: Partial<Record<GasId, number>>) {
  let sum = 0;
  const unknown: Record<string, number> = {};
  let oxygen = 0;
  const count = (id: string, mmol: number, heat: number | undefined) => {
    oxygen += (parseFormula(id).atoms.O ?? 0) * mmol;
    if (heat === undefined) unknown[id] = (unknown[id] ?? 0) + mmol;
    else sum += heat * mmol;
  };
  for (const [id, c] of Object.entries(solution.conc)) if (id !== 'starch') count(id, c * state.volume, COMPLEX_BY_ID.has(id) ? undefined : SPECIES[id]?.heat);
  for (const [id, n] of Object.entries(state.solids)) count(id, n, solidById.get(id)!.heat);
  for (const [id, n] of Object.entries(state.inert)) count(id, n, INERT[id]!.heat);
  for (const [id, n] of Object.entries(gone)) count(id, n!, GASES[id as GasId].heat);
  return { sum, unknown, oxygen };
}

/* ---------- running ---------- */

interface Run {
  state: VesselState;
  solution: Solution;
  done: { rule: OneWay; extent: number }[];
  gone: Partial<Record<GasId, number>>;
}
const available = (state: VesselState, id: string): number => {
  if (id === 'H2O') return state.volume > 0 ? Infinity : 0;
  if (id in INERT) return state.inert[id] ?? 0;
  return Math.min(...Object.entries(made(id)).filter(([c]) => c !== 'H+').map(([c, n]) => (state.dissolved[c] ?? 0) / n), Infinity);
};
const shift = (state: VesselState, of: Amounts, by: number, gone: Partial<Record<GasId, number>>) => {
  for (const [id, n] of Object.entries(of)) {
    if (isGas(id) && by > 0 && !(id === 'Cl2')) {
      if (id === 'SO2' || id === 'CO2') addTo(state.dissolved, made(id === 'SO2' ? 'H2SO3' : 'H2CO3'), n * by);
      else gone[id] = (gone[id] ?? 0) + n * by;
    } else if (id in INERT) state.inert[id] = Math.max(0, (state.inert[id] ?? 0) + n * by);
    else addTo(state.dissolved, made(id), n * by);
  }
  for (const id of Object.keys(state.dissolved)) if (id !== 'H+' && Math.abs(state.dissolved[id]!) < 1e-9) delete state.dissolved[id];
};

function react(run: Run, rule: OneWay): boolean {
  const { state } = run;
  if (rule.warm && state.temperature < rule.warm) return false;
  if (rule.catalyst && !state.inert[rule.catalyst]) return false;
  const limit = Math.min(...Object.entries(rule.from).map(([id, n]) => (id === 'H+' || id === 'OH-' ? Infinity : available(state, id) / n)));
  if (!Number.isFinite(limit) || limit < 1e-6) return false;
  const ok = (solution: Solution) =>
    solution.ph <= (rule.phMax ?? 99) && solution.ph >= (rule.phMin ?? -99) &&
    Object.entries(rule.least ?? {}).every(([id, c]) => (solution.conc[id] ?? 0) >= c);
  if (!ok(run.solution)) return false;
  const after = (x: number) => {
    const dissolved = { ...state.dissolved };
    for (const [id, n] of Object.entries(rule.from)) if (!(id in INERT)) addTo(dissolved, made(id), -n * x);
    for (const [id, n] of Object.entries(rule.to)) if (!(id in INERT)) addTo(dissolved, isGas(id) && id !== 'Cl2' ? {} : made(id), n * x);
    return speciate(dissolved, state.volume);
  };
  let extent = limit;
  // Acid or alkali can run out first: go only as far as the conditions still hold.
  if ((rule.from['H+'] || rule.from['OH-']) && !ok(after(limit))) {
    let low = 0;
    let high = limit;
    for (let i = 0; i < 26; i++) {
      const mid = (low + high) / 2;
      if (ok(after(mid))) low = mid;
      else high = mid;
    }
    extent = low;
  }
  if (extent < 1e-6) return false;
  shift(state, rule.from, -extent, run.gone);
  shift(state, rule.to, extent, run.gone);
  run.done.push({ rule, extent });
  return true;
}

/** Lets gas that no longer fits in the water leave it. */
function degas(run: Run): boolean {
  let left = false;
  for (const { gas, species, limit, hot } of ESCAPE) {
    const allowed = run.state.temperature >= 90 ? hot : run.state.temperature >= 45 ? Math.max(hot, limit * 0.15) : limit;
    for (let i = 0; i < 40; i++) {
      const excess = ((run.solution.conc[species] ?? 0) - allowed) * run.state.volume;
      if (excess < 1e-4 * Math.max(1, run.state.volume * 0.1)) break;
      addTo(run.state.dissolved, made(species), -excess);
      run.gone[gas] = (run.gone[gas] ?? 0) + excess;
      run.solution = balance({ ...run.state }).solution;
      const b = balance(run.state);
      run.state.dissolved = b.dissolved;
      run.state.solids = b.solids;
      left = true;
    }
  }
  return left;
}

function settle(run: Run) {
  if (run.state.volume <= 0) return;
  for (let round = 0; round < 30; round++) {
    const b = balance(run.state);
    run.state.dissolved = b.dissolved;
    run.state.solids = b.solids;
    run.solution = b.solution;
    const fired = ALL_ONE_WAY.some((rule) => react(run, rule));
    if (!fired && !degas(run)) break;
  }
}

const copy = (s: VesselState): VesselState => ({ ...s, dissolved: { ...s.dissolved }, solids: { ...s.solids }, inert: { ...s.inert }, indicators: { ...s.indicators }, gases: {} });
const ZERO: Solution = { ph: 7, conc: {} };
const solutionOf = (s: VesselState) => (s.volume > 0 ? speciate(s.dissolved, s.volume) : ZERO);

/** One portion of liquid, or all of a solid. */
function pour(state: VesselState, reagent: Reagent, amount: number, strength: number): { mixed: VesselState; apart: VesselState[] } {
  const mixed = copy(state);
  const only = copy(emptyVessel(state.kind));
  if (reagent.indicator) mixed.indicators[reagent.indicator] = (mixed.indicators[reagent.indicator] ?? 0) + amount;
  else if (reagent.drops) mixed.dissolved.starch = (mixed.dissolved.starch ?? 0) + amount * 0.01;
  else if (reagent.solvent) mixed.organic += amount;
  else if (reagent.strengths) {
    addTo(mixed.dissolved, contentsOf(reagent, strength), amount);
    mixed.volume += amount;
    addTo(only.dissolved, contentsOf(reagent, strength), amount);
    only.volume = amount;
  } else {
    const mmol = (amount / molarMass(reagent.formula)) * 1000;
    if (reagent.inert) {
      mixed.inert[reagent.inert] = (mixed.inert[reagent.inert] ?? 0) + mmol;
      only.inert[reagent.inert] = mmol;
      if (INERT[reagent.inert]!.form === 'metal') mixed.metalStart += mmol;
    } else if (solidById.has(reagent.formula)) {
      mixed.solids[reagent.formula] = (mixed.solids[reagent.formula] ?? 0) + mmol;
      only.solids[reagent.formula] = mmol;
    } else addTo(mixed.dissolved, componentsOf(reagent.gives), mmol);
  }
  return { mixed, apart: [state, only] };
}

const fail = (state: VesselState, error: VesselError): VesselOutcome => {
  const solution = solutionOf(state);
  return { state, error, looks: [lookOf(state, solution, 0)], sights: [], equations: [], limiting: [], notModelled: [], warnings: [], heat: 0, ph: state.volume > 0 ? solution.ph : null };
};

/** What the vessel looks like at rest, without doing anything. */
export const lookNow = (state: VesselState): Look => lookOf(state, solutionOf(state), 0);

export function actVessel(before: VesselState, action: VesselAction): VesselOutcome {
  if (action.type === 'test') return gasTest(before, action.test);
  if (action.type === 'filter') {
    if (!Object.keys(before.solids).length && !Object.keys(before.inert).length) return fail(before, 'reactions.error.empty');
    const state: VesselState = { ...before, solids: {}, inert: {}, coating: null, metalStart: 0 };
    const solution = solutionOf(state);
    return { ...fail(state, 'reactions.error.empty'), error: null, looks: [lookOf(state, solution, 0)], sights: [{ kind: 'stays_clear' }] };
  }
  const runs: Run[] = [];
  const begin = (state: VesselState): Run => ({ state, solution: solutionOf(state), done: [], gone: {} });
  let apart: VesselState[] = [before];

  if (action.type === 'add') {
    const reagent = reagentById.get(action.reagent);
    if (!reagent) return fail(before, 'reactions.error.unknown');
    const { amount } = action;
    const strength = action.strength ?? reagent.usual ?? 0;
    const most = reagent.drops ? 20 : reagent.strengths ? CAPACITY[before.kind] : 20;
    if (!Number.isFinite(amount) || amount <= 0 || amount > most || (reagent.strengths && !reagent.strengths.includes(strength))) return fail(before, 'reactions.error.amount');
    if (reagent.strengths && before.volume + before.organic + amount > CAPACITY[before.kind] * 0.9 + 1e-9) return fail(before, 'reactions.error.full');
    const reactive = ['Na', 'K', 'Ca'];
    const metals = reactive.filter((m) => m === reagent.inert || before.inert[m]);
    if (metals.length) {
      // Group 1 metals with acid, or more than a rice-grain piece, are never done in a school laboratory.
      const solution = reagent.strengths ? speciate(contentsOf(reagent, strength), 1) : solutionOf(before);
      if (solution.ph < 5) return fail(before, 'reactions.error.danger_metal');
      if (reagent.inert && amount > (reagent.inert === 'Ca' ? 0.5 : 0.05) + 1e-9) return fail(before, 'reactions.error.much_metal');
    }
    const portions = reagent.strengths && !reagent.solvent && before.volume > 0 ? 5 : 1;
    let state = before;
    for (let i = 0; i < portions; i++) {
      const next = pour(state, reagent, amount / portions, strength);
      const run = begin(next.mixed);
      settle(run);
      plate(before, run);
      runs.push(run);
      state = run.state;
    }
    const whole = pour(before, reagent, amount, strength);
    apart = whole.apart;
  } else if (action.type === 'bubble') {
    if (before.volume <= 0) return fail(before, 'reactions.error.empty');
    let state = before;
    for (let i = 0; i < 5; i++) {
      const next = copy(state);
      const run = begin(next);
      // A slow stream: one turn of bubbling brings about 0.01 mol of gas to each dm3.
      const burst = 0.0022 * before.volume;
      if (action.gas === 'CO2') addTo(next.dissolved, made('H2CO3'), burst);
      else if (action.gas === 'SO2') addTo(next.dissolved, made('H2SO3'), burst);
      else {
        const ethene = burst * 4;
        for (const rule of BUBBLED) {
          const { C2H4: gas = 0, ...others } = rule.from;
          const capped = Math.min(ethene / gas, ...Object.entries(others).filter(([id]) => id !== 'H+' && id !== 'H2O').map(([id, n]) => available(next, id) / n));
          if (capped < 1e-7) continue;
          const part: Run = { ...run, done: [] };
          if (run.solution.ph > (rule.phMax ?? 99) || run.solution.ph < (rule.phMin ?? -99)) continue;
          shift(next, others, -capped, part.gone);
          // The organic products stay dissolved and colourless, so they are not followed further.
          shift(next, Object.fromEntries(Object.entries(rule.to).filter(([id]) => !id.startsWith('C2H'))), capped, part.gone);
          run.done.push({ rule, extent: capped });
          break;
        }
      }
      settle(run);
      runs.push(run);
      state = run.state;
    }
  } else {
    const target = HEAT[action.to];
    const next = copy(before);
    if (action.to === 'roast') {
      if (before.volume > 0) return fail(before, 'reactions.error.roast_wet');
      if (!Object.keys(before.solids).length && !Object.keys(before.inert).length) return fail(before, 'reactions.error.roast_nothing');
      const run = begin(next);
      next.temperature = ROOM_TEMPERATURE;
      for (const roast of ROASTS) {
        const mmol = next.solids[roast.from] ?? 0;
        if (!mmol) continue;
        delete next.solids[roast.from];
        for (const [id, n] of Object.entries(roast.to)) {
          if (isGas(id)) run.gone[id] = (run.gone[id] ?? 0) + n * mmol;
          else next.inert[id] = (next.inert[id] ?? 0) + n * mmol;
        }
        run.done.push({ rule: { id: `roast_${roast.from}`, from: { [roast.from]: 1 }, to: roast.to, source: 'water2' }, extent: mmol });
      }
      runs.push(run);
      return report(before, [before], runs, action);
    }
    if (before.volume <= 0) return fail(before, 'reactions.error.empty');
    next.temperature = target;
    const run = begin(next);
    settle(run);
    plate(before, run);
    runs.push(run);
  }
  return report(before, apart, runs, action);
}

/** Metal set free from solution: a coat on the metal that displaced it, or a mirror on the glass. */
function plate(before: VesselState, run: Run) {
  for (const { rule } of run.done) {
    if (rule.id.startsWith('tollens')) run.state.mirror = true;
    const product = DISPLACEMENTS.includes(rule) ? Object.keys(rule.to).find((id) => METAL_IDS.has(id)) : undefined;
    if (product) run.state.coating = product;
  }
  const { coating } = run.state;
  const others = METALS.some((m) => m.metal !== coating && (run.state.inert[m.metal] ?? 0) > 1e-6);
  if (coating && !others && !before.coating) run.state.coating = coating;
}

const vigourOf = (mmol: number, volume: number): 'gentle' | 'brisk' | 'violent' => {
  const perVolume = mmol / Math.max(1, volume);
  return perVolume > 0.25 ? 'violent' : perVolume > 0.03 ? 'brisk' : 'gentle';
};

/** Which acid-base change, if any, explains the difference between mixing and balance. */
function protonChange(start: Solution[], volumes: number[], end: Solution, volume: number): Equation | null {
  const change = (id: string) => (end.conc[id] ?? 0) * volume - start.reduce((sum, s, i) => sum + (s.conc[id] ?? 0) * volumes[i]!, 0);
  const acid = -change('H+');
  const base = -change('OH-');
  const scale = Math.max(acid, base);
  if (scale < 0.004) return null;
  const one = { kind: 'acid_base' as const };
  const weak = (sign: 1 | -1) => {
    let best: { from: string; to: string; n: number; source: SourceId } | null = null;
    for (const [id, s] of Object.entries(SPECIES)) {
      const [base2, ...rest] = Object.entries(s.of).filter(([c]) => c !== 'H+');
      const h = s.of['H+'] ?? 0;
      if (!base2 || rest.length || base2[1] !== 1 || h < 1 || id === 'HCrO4-') continue;
      const partner = h === 1 ? base2[0] : Object.keys(SPECIES).find((o) => SPECIES[o]!.of[base2[0]] === 1 && (SPECIES[o]!.of['H+'] ?? 0) === h - 1 && Object.keys(SPECIES[o]!.of).length === 2);
      if (!partner) continue;
      const moved = sign === 1 ? Math.min(change(id), -change(partner)) : Math.min(-change(id), change(partner));
      if (moved > scale * 0.3 && moved > (best?.n ?? 0)) best = { from: sign === 1 ? partner : id, to: sign === 1 ? id : partner, n: moved, source: 'ka' };
    }
    return best;
  };
  if (acid > 0.004 && base > 0.004 && Math.min(acid, base) > scale * 0.5) return { ...one, text: equationText({ 'H+': 1, 'OH-': 1 }, { H2O: 1 }), source: 'heat' };
  if (acid > base) {
    const w = weak(1);
    return w ? { ...one, text: equationText({ [w.from]: 1, 'H+': 1 }, { [w.to]: 1 }), source: w.source } : null;
  }
  const w = weak(-1);
  return w ? { ...one, text: equationText({ [w.from]: 1, 'OH-': 1 }, { [w.to]: 1, H2O: 1 }), source: w.source } : null;
}

function report(before: VesselState, apartStates: readonly VesselState[], runs: readonly Run[], action: VesselAction): VesselOutcome {
  const last = runs.at(-1)!;
  const state = last.state;
  const gone: Partial<Record<GasId, number>> = {};
  for (const run of runs) for (const [id, n] of Object.entries(run.gone)) gone[id as GasId] = (gone[id as GasId] ?? 0) + n!;
  state.gases = Object.fromEntries(Object.entries(gone).filter(([, n]) => n! > 1e-3));
  const volume = state.volume;
  const sights: Sight[] = [];
  const equations: Equation[] = [];
  const limiting: { used: string; left: string }[] = [];
  const say = (e: Equation) => equations.some((x) => x.text === e.text) || equations.push(e);

  /* one-way reactions */
  const extents = new Map<OneWay, number>();
  for (const run of runs) for (const { rule, extent } of run.done) extents.set(rule, (extents.get(rule) ?? 0) + extent);
  for (const [rule, extent] of extents) {
    if (extent < 2e-5 * Math.max(1, volume)) continue;
    const kind = rule.id.startsWith('roast') ? 'decomposition' : 'redox';
    say({ text: equationText(rule.from, rule.to), kind, source: rule.source });
    const left = Object.keys(rule.from).filter((id) => id !== 'H+' && id !== 'H2O' && id !== 'OH-' && id !== 'C2H4').map((id) => ({ id, n: available(state, id) }));
    const used = left.find((x) => x.n < 1e-4 * Math.max(1, volume));
    const over = left.find((x) => x !== used && x.n > 1e-3 * Math.max(0.1, volume / 10));
    if (used && over) limiting.push({ used: prettyFormula(used.id), left: prettyFormula(over.id) });
    if (rule.id === 's2o3_acid') sights.push({ kind: 'cloudy_sulfur' });
  }

  /* precipitates */
  const start: Record<string, number> = {};
  for (const s of apartStates) for (const [id, n] of Object.entries(s.solids)) start[id] = (start[id] ?? 0) + n;
  const seenAt = SEEN * 0.02 * Math.max(1, volume);
  for (const s of action.type === 'heat' && action.to === 'roast' ? [] : SOLIDS) {
    const was = start[s.id] ?? 0;
    const now = state.solids[s.id] ?? 0;
    const most = Math.max(...runs.map((run) => run.state.solids[s.id] ?? 0));
    const formula = prettyFormula(s.id);
    const ions = Object.fromEntries(Object.entries(s.of).map(([id, n]) => (id === 'H+' && n < 0 ? ['OH-', -n] : [id, n])));
    const from = s.id === 'Ag2O' ? { 'Ag+': 2, 'OH-': 2 } : s.id === 'C6H5COOH' ? { 'C6H5COO-': 1, 'H+': 1 } : ions;
    const to = s.id === 'Ag2O' ? { Ag2O: 1, H2O: 1 } : { [s.id]: 1 };
    if (now - was > seenAt) {
      sights.push({ kind: 'precipitate', formula, word: s.word });
      say({ text: equationText(from, to), kind: 'precipitation', source: s.source });
      const [a, b] = Object.entries(s.of).filter(([id]) => id !== 'H+');
      if (a && b) {
        const rest = [a, b].map(([id, n]) => ({ id, n: (state.dissolved[id] ?? 0) / n })).sort((x, y) => x.n - y.n);
        if (rest[1]!.n > 0.05 * now && rest[0]!.n < 0.1 * rest[1]!.n) limiting.push({ used: prettyFormula(rest[0]!.id), left: prettyFormula(rest[1]!.id) });
      }
    } else if (was - now > seenAt || most - now > Math.max(seenAt, 0.15 * most)) {
      if (most > Math.max(was, now) + seenAt && was < seenAt) {
        sights.push({ kind: 'precipitate', formula, word: s.word, brief: true });
        say({ text: equationText(from, to), kind: 'precipitation', source: s.source });
      }
      sights.push({ kind: 'dissolves', formula, word: s.word, ...(now > seenAt ? { brief: true } : {}) });
      // What took the ion away: a complex, or acid.
      const metal = Object.keys(s.of).find((id) => COMPLEXES.some((x) => x.metal === id && !x.quiet));
      const complex = COMPLEXES.filter((x) => x.metal === metal && !x.quiet).sort((x, y) => (last.solution.conc[y.id] ?? 0) - (last.solution.conc[x.id] ?? 0))[0];
      const n = metal ? s.of[metal]! : 1;
      if (complex && (last.solution.conc[complex.id] ?? 0) * volume > 0.3 * n * (Math.max(was, most) - now)) {
        const others = Object.fromEntries(Object.entries(ions).filter(([id]) => id !== metal));
        const need = { [s.id]: 1, [complex.ligand]: complex.n * n };
        const give: Record<string, number> = { [complex.id]: n, ...others };
        if (s.id === 'Ag2O') {
          Object.assign(need, { H2O: 1 });
          give['OH-'] = 2;
        }
        const both = Math.min(need[complex.ligand] ?? 0, give[complex.ligand] ?? 0);
        need[complex.ligand]! -= both;
        if (give[complex.ligand]) give[complex.ligand]! -= both;
        say({ text: equationText(need, give), kind: 'complex', source: complex.source });
      } else if (last.solution.ph < 7 || s.of['CO3^2-']) {
        const out: Record<string, number> = { [metal ?? Object.keys(s.of).find((id) => id !== 'H+' && SPECIES[id]!.heat !== undefined)!]: 1 };
        if (s.of['CO3^2-'] && gone.CO2) {
          const ion2 = Object.keys(s.of).find((id) => id !== 'CO3^2-')!;
          say({ text: equationText({ [s.id]: 1, 'H+': 2 }, { [ion2]: s.of[ion2]!, CO2: 1, H2O: 1 }), kind: 'gas', source: 'ka' });
        } else if (s.of['CO3^2-'] && action.type === 'bubble') {
          const ion2 = Object.keys(s.of).find((id) => id !== 'CO3^2-')!;
          say({ text: equationText({ [s.id]: 1, CO2: 1, H2O: 1 }, { [ion2]: s.of[ion2]!, 'HCO3-': 2 }), kind: 'acid_base', source: 'ka' });
        } else if ((s.of['H+'] ?? 0) < 0 && s.id !== 'Ag2O') say({ text: equationText({ [s.id]: 1, 'H+': -s.of['H+']! }, { ...Object.fromEntries(Object.keys(out).map((id) => [id, 1])), H2O: -s.of['H+']! }), kind: 'acid_base', source: s.source });
      } else if (s.id === 'C6H5COOH') say({ text: equationText({ C6H5COOH: 1, 'OH-': 1 }, { 'C6H5COO-': 1, H2O: 1 }), kind: 'acid_base', source: 'benzoic' });
    }
  }

  /* complexes formed straight from the ion */
  const starts = apartStates.map(solutionOf);
  const startAmount = (id: string) => starts.reduce((sum, s, i) => sum + (s.conc[id] ?? 0) * apartStates[i]!.volume, 0);
  for (const x of COMPLEXES) {
    if (x.quiet) continue;
    const grew = (last.solution.conc[x.id] ?? 0) * volume - startAmount(x.id);
    const strong = x.at ? 0.06 * x.at : 2e-3;
    if (grew / Math.max(1e-9, volume) > strong && !equations.some((e) => e.text.includes(prettyFormula(x.id)))) {
      const phenol = x.ligand === 'C6H5O-';
      say({
        text: phenol ? equationText({ [x.metal]: 1, C6H5OH: 1 }, { [x.id]: 1, 'H+': 1 }, '⇌') : equationText({ [x.metal]: 1, [x.ligand]: x.n }, { [x.id]: 1 }, '⇌'),
        kind: 'complex', source: x.source,
      });
      if (phenol) sights.push({ kind: 'violet' });
    }
  }
  /* chromate and dichromate */
  const di = (last.solution.conc['HCrO4-'] ?? 0) * volume - startAmount('HCrO4-');
  if (Math.abs(di) > 1e-3 * volume && state.dissolved['CrO4^2-'])
    say({ text: di > 0 ? equationText({ 'CrO4^2-': 2, 'H+': 2 }, { 'Cr2O7^2-': 1, H2O: 1 }, '⇌') : equationText({ 'Cr2O7^2-': 1, 'OH-': 2 }, { 'CrO4^2-': 2, H2O: 1 }, '⇌'), kind: 'acid_base', source: 'chromate' });

  /* gases */
  const madeByRule = new Set([...extents.keys()].flatMap((rule) => Object.keys(rule.to)));
  for (const [id, n] of Object.entries(gone) as [GasId, number][]) {
    if (n < 2e-4 * Math.max(5, volume)) continue;
    if (action.type === 'bubble' && id === action.gas) continue;
    sights.push({ kind: 'gas', gas: id, vigour: id === 'NH3' ? 'gentle' : vigourOf(n, volume || 20) });
    if (!madeByRule.has(id)) {
      const more = (a: string, b: string) => startAmount(a) >= startAmount(b);
      if (id === 'CO2' && !equations.some((e) => e.text.includes('CO₂(g)')))
        say({ text: more('CO3^2-', 'HCO3-') ? equationText({ 'CO3^2-': 1, 'H+': 2 }, { CO2: 1, H2O: 1 }) : equationText({ 'HCO3-': 1, 'H+': 1 }, { CO2: 1, H2O: 1 }), kind: 'gas', source: 'ka' });
      if (id === 'SO2') say({ text: equationText({ 'SO3^2-': 1, 'H+': 2 }, { SO2: 1, H2O: 1 }), kind: 'gas', source: 'ka' });
      if (id === 'NH3') say({ text: startAmount('NH4+') > startAmount('NH3') ? equationText({ 'NH4+': 1, 'OH-': 1 }, { NH3: 1, H2O: 1 }).replace('NH₃(aq)', 'NH₃(g)') : 'NH₃(aq) → NH₃(g)', kind: 'gas', source: 'kb' });
    }
  }

  const proton = volume > 0 && action.type === 'add' && !(gone.CO2 && gone.CO2 > 1e-3) ? protonChange(starts, apartStates.map((s) => s.volume), last.solution, volume) : null;
  if (proton && !equations.some((e) => e.kind === 'precipitation' || e.kind === 'redox' || e.kind === 'complex')) say(proton);

  /* metals */
  for (const [id, was] of Object.entries(apartStates.reduce<Record<string, number>>((sum, s) => addTo(sum, s.inert, 1), {}))) {
    if (!METAL_IDS.has(id) || (state.inert[id] ?? 0) > was - 1e-5) continue;
    sights.push({ kind: (state.inert[id] ?? 0) < 1e-4 ? 'metal_used' : 'metal_left', formula: id });
  }
  if (state.coating && state.coating !== before.coating) sights.push({ kind: 'coating', formula: state.coating, word: INERT[state.coating]!.word });
  if (state.mirror && !before.mirror) sights.push({ kind: 'mirror' });
  for (const id of ['CuI', 'MnO2', 'C6H3Br3O', 'C8H8N4O4', 'C9H10N4O4'])
    if ((state.inert[id] ?? 0) > (before.inert[id] ?? 0) + seenAt && !(action.type === 'add' && reagentById.get(action.reagent)?.inert === id)) sights.push({ kind: 'precipitate', formula: prettyFormula(id), word: INERT[id]!.word });

  /* looks and colour */
  const looks = runs.map((run) => {
    const mine = Object.entries(run.gone).reduce((sum, [id, n]) => sum + (n ?? 0) * (id === 'NH3' ? 0.1 : 1), 0);
    return lookOf({ ...run.state, gases: state.gases }, run.solution, mine > 1e-4 ? Math.min(1, 0.15 + (mine * runs.length) / Math.max(1, volume) * 2.2) : action.type === 'bubble' ? 0.25 : 0);
  });
  const now = looks.at(-1)!;
  const was = lookNow(before);
  const { blue } = liquidColour(state, last.solution);
  if (blue && !liquidColour(before, solutionOf(before)).blue) sights.push({ kind: 'blue_black' });
  const reagent = action.type === 'add' ? reagentById.get(action.reagent) : undefined;
  const diluted = reagent?.id === 'water';
  if (volume > 0 && before.volume > 0 && apart(was.colour, now.colour) > (diluted ? 0.1 : 0.07)) sights.push({ kind: 'colour', from: was.colour, to: now.colour });
  if (now.organic && now.organic !== was.organic) {
    if ((state.dissolved.I2 ?? 0) > 1e-4) sights.push({ kind: 'organic_violet' });
    else if ((state.dissolved.Br2 ?? 0) > 1e-4) sights.push({ kind: 'organic_orange' });
  }

  /* heat */
  let heat: number | null = 0;
  if (volume > 0 && action.type === 'add') {
    const parts = apartStates.map((s, i) => enthalpy(s, starts[i]!, {}));
    const end = enthalpy(state, last.solution, gone);
    const oxygen = end.oxygen - parts.reduce((sum, p) => sum + p.oxygen, 0);
    const unknown = { ...end.unknown };
    for (const p of parts) for (const [id, n] of Object.entries(p.unknown)) unknown[id] = (unknown[id] ?? 0) - n;
    const missing = Math.max(0, ...Object.values(unknown).map(Math.abs));
    // Oxygen that left the listed substances went into water, or came out of it.
    const joules = end.sum - parts.reduce((sum, p) => sum + p.sum, 0) - oxygen * SPECIES.H2O!.heat!;
    if (missing > 0.02 * Math.max(0.05, ...[...extents.values()], volume * 0.01)) heat = equations.length ? null : 0;
    else heat = -joules / (volume * 4.18);
    if (heat !== null && Math.abs(heat) < 0.1) heat = 0;
    const mixing = (before.volume * before.temperature + (volume - before.volume) * ROOM_TEMPERATURE) / volume;
    state.temperature = Math.min(100, mixing + (heat ?? 0));
    if (heat && Math.abs(heat) >= 0.3) sights.push({ kind: heat > 0 ? 'warmer' : 'cooler', by: Math.abs(heat) });
  }

  if (!sights.length && !equations.length) sights.push({ kind: 'none' });

  /* honesty and safety */
  const has = (id: string) => (id === 'OH-' ? last.solution.ph > 11.5 : id === 'H+' ? last.solution.ph < 1.5 : id in INERT ? (state.inert[id] ?? 0) > 1e-4 : (state.dissolved[id] ?? 0) > 5e-4 * Math.max(1, volume));
  const notModelled = volume > 0 ? NOT_MODELLED.filter((x) => x.all.every(has)).map((x) => x.all.map(prettyFormula)) : [];
  const warnings: VesselOutcome['warnings'][number][] = [];
  if (Object.entries(gone).some(([id, n]) => n! > 1e-3 && GASES[id as GasId].harmful) || (last.solution.conc.H2SO3 ?? 0) > 0.005) warnings.push('fume_cupboard');
  if ((gone.H2 ?? 0) > 1e-3) warnings.push('flammable_gas');
  if (state.temperature > 50) warnings.push('hot');
  if (sights.some((s) => s.kind === 'gas' && s.vigour === 'violent')) warnings.push('violent');
  return { state, error: null, looks, sights, equations, limiting, notModelled, warnings, heat, ph: volume > 0 ? last.solution.ph : null };
}

/** Tests of the gas that stands above the mixture since the last change. */
function gasTest(state: VesselState, test: GasTest): VesselOutcome {
  const there = (id: GasId) => (state.gases[id] ?? 0) > 1e-3;
  const result = ((): (Sight & { kind: 'test' })['result'] => {
    switch (test) {
      case 'red_litmus': return there('NH3') ? 'blue' : 'nothing';
      case 'blue_litmus': return there('Cl2') ? 'bleached' : there('SO2') || there('NO2') || there('CO2') ? 'red' : 'nothing';
      case 'burning_splint': return there('H2') ? 'pop' : there('CO2') || there('SO2') ? 'goes_out' : 'nothing';
      case 'glowing_splint': return there('O2') ? 'relights' : 'nothing';
      case 'limewater': return there('CO2') || there('SO2') ? 'milky' : 'nothing';
      case 'hcl_rod': return there('NH3') ? 'fumes' : 'nothing';
    }
  })();
  return { ...fail(state, 'reactions.error.empty'), error: null, sights: [{ kind: 'test', test, result }] };
}

/** Replays a list of actions. Refused ones change nothing. */
export const replayVessel = (kind: VesselKind, actions: readonly VesselAction[]): VesselOutcome => {
  let out = { ...fail(emptyVessel(kind), 'reactions.error.empty'), error: null } as VesselOutcome;
  for (const action of actions) out = actVessel(out.state, action);
  return out;
};
export const sourceOf = (id: SourceId) => REACTION_SOURCES[id];
