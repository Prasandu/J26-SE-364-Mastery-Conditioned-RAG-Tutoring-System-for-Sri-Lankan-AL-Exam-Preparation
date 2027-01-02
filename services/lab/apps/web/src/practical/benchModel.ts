/**
 * What is on the bench, as data. One pure description is drawn by both laboratories.
 * It shows recorded engine state: which steps were accepted and the appearance the engine or the
 * practical's own definition gives. Fill levels and sizes are illustrative, never readings.
 */
import type {
  TeachingApparatusKind,
  TeachingColour,
  TeachingDefinition,
} from '@vlab/contracts';
import { isGlass, profileOf } from './profiles';

/** Every instrument in the shared register; nothing else can be put on the bench. */
export type BenchKind = TeachingApparatusKind;
export type BenchEffect = TeachingDefinition['tests'][number]['steps'][number]['effect'];
export type BenchVisual = TeachingDefinition['outcomes'][number]['visual'] | 'ring';
export type Vec3 = readonly [number, number, number];

export const COLOURS: Readonly<Record<TeachingColour, string>> = {
  clear: '#cfeaf6',
  white: '#f7f9fa',
  pale_blue: '#8fd0f2',
  deep_blue: '#1b3fae',
  blue: '#2f7fe0',
  green: '#3fa45f',
  pale_green: '#b4dfae',
  pink: '#ec7fae',
  pale_pink: '#f8cfe0',
  purple: '#7d2fa0',
  yellow: '#f3d43b',
  orange: '#f08a2c',
  red: '#d9363e',
  brown: '#8f5230',
  grey: '#8b949c',
  pale_yellow: '#f5ecaa',
  pale_orange: '#f9c793',
  blood_red: '#9c1422',
  pale_brown: '#c9a27c',
  dark_brown: '#57301a',
  blue_green: '#2a9d98',
  black: '#26282b',
};
export const WATER = COLOURS.clear;

/** What a vessel looks like: hex colours, so handbook models can use their own. */
export interface Appearance {
  colour: string;
  second: string | null;
  visual: BenchVisual;
}
export interface Contents {
  level: number;
  colour: string;
  solid: string | null;
  solidForm: 'powder' | 'metal';
  /** Upper layer. */
  layer: string | null;
  coating: string | null;
  mirror: boolean;
  gas: string | null;
  cloudy: boolean;
  ring: string | null;
  bubbles: boolean;
  flame: string | null;
  on: boolean;
  /** How the mixture behaves, for the parts of the bench that know it. */
  mix?: MixLook;
  /** New colour spreading through the liquid while something is poured in. */
  flow?: { from: string; to: string; t: number };
}
export interface MixLook {
  /** 0 clear like water, 1 cannot be seen through. */
  depth: number;
  cloud: { colour: string; amount: number } | null;
  bed: { colour: string; amount: number } | null;
  /** 0 still, 1 violent. */
  fizz: number;
  boiling: boolean;
  /** Share of a piece of metal that has not reacted. */
  metalLeft: number;
  /** Share of the liquid that lies below `layer`. */
  below: number;
}
export const EMPTY: Contents = {
  level: 0,
  colour: WATER,
  solid: null,
  solidForm: 'powder',
  layer: null,
  coating: null,
  mirror: false,
  gas: null,
  cloudy: false,
  ring: null,
  bubbles: false,
  flame: null,
  on: false,
};
/** Extra facts for the few instruments that are not plain vessels. */
export interface ItemData {
  tube?: string;
  polarity?: string;
  shape?: string | null;
  bonds?: number;
  lonePairs?: number;
  formula?: string;
  /** Sign of sample minus riders on the beam balance. */
  tilt?: number;
  display?: string;
  strip?: string;
  /** Colour of the glow in a discharge tube. */
  glow?: string;
  /** Written on a label stuck to the glass, one entry per line. */
  tag?: readonly string[];
  /** Which way a field bends the beam in an imported practical: up, down or not at all. */
  bend?: number;
}
export interface BenchItem {
  id: string;
  kind: BenchKind;
  label: string;
  x: number;
  y: number;
  z: number;
  /** Anticlockwise, radians, about the middle of the item. */
  tilt: number;
  contents: Contents;
  data: ItemData;
  /** Glass tubing drawn between fixed points instead of at x/y/z. */
  path?: readonly Vec3[];
  /** The instrument this one rests on or in; it goes where that one goes. */
  on?: string;
  /** Where the clamp of a retort stand holds: how far to the right, how high, and its slope. */
  grip?: Vec3;
  /** Furniture added by the drawing; it is not an instrument of the practical. */
  decor?: boolean;
}
/** A connecting wire between two terminals. Drawn only; it cannot be picked up. */
export interface Wire {
  path: readonly Vec3[];
  colour: string;
}
/** One block that keeps the hand tools next to each other, upright and in reach. */
export interface Stand {
  left: number;
  right: number;
  z: number;
  slots: readonly number[];
}
export interface BenchScene {
  items: readonly BenchItem[];
  wires?: readonly Wire[];
  /** Places for the hand tools, kept while a tool is in use somewhere else. */
  stands?: readonly Stand[];
  /** Board at the back for instruments that find no room on the bench. */
  shelf?: { left: number; right: number };
}
export interface BenchStep {
  id: string;
  toolId: string;
  targetId: string | null;
  effect: BenchEffect;
  appearance: Appearance | null;
  /** What the step leaves in or on other instruments, where the usual rules are not enough. */
  set?: Readonly<Record<string, Partial<Contents>>>;
  /** Instruments left resting on another one (its id), or put back in their place (null). */
  seat?: Readonly<Record<string, string | null>>;
}
export interface BenchSpec {
  items: readonly { id: string; kind: BenchKind; label: string; data?: ItemData }[];
  steps: readonly BenchStep[];
  /** The vessel the reaction happens in. */
  mainId: string | null;
  start: { colour: string; form: 'solution' | 'solid' | 'metal' | 'gas' } | null;
  /** Final appearance once every step is done. */
  outcome: Appearance | null;
  /** Colours of reagents in their own containers, when known. */
  reagents?: Readonly<Record<string, string>>;
  flameColour?: string | null;
  /** What stands ready in other vessels before the first step. */
  begin?: Readonly<Record<string, Partial<Contents>>>;
}

const VESSELS: readonly BenchKind[] = [
  'test_tube',
  'conical_flask',
  'beaker',
  'separating_funnel',
  'round_flask',
  'boiling_tube',
  'stoppered_bottle',
  'volumetric_flask',
  'calorimeter',
  'crucible',
  'gas_collector',
  'watch_glass',
  'mortar',
  'filter_flask',
  'evaporating_dish',
  'trough',
  'burette',
];
/** What is watched when nothing on the bench holds a liquid. */
const DISPLAYS: readonly BenchKind[] = ['cathode_tube', 'wire_loop', 'molecular_kit', 'electrode'];
export const isVessel = (kind: BenchKind) => VESSELS.includes(kind);
const SOURCES: readonly BenchKind[] = [
  'reagent_bottle',
  'dropper',
  'measuring_cylinder',
  'beaker',
  'conical_flask',
  'pipette',
  'funnel',
];

const kindsOf = (items: BenchSpec['items']) => new Set(items.map((i) => i.kind));

/** The vessel the reaction happens in, when the practical does not name it. */
export function mainVessel(
  items: BenchSpec['items'],
  steps: readonly BenchStep[],
): string | null {
  const kindOf = (id: string | null) => items.find((i) => i.id === id)?.kind;
  const acted = [...steps]
    .reverse()
    .filter((s) => s.appearance)
    .map((s) => s.targetId ?? s.toolId)
    .find((id) => {
      const kind = kindOf(id);
      return kind === 'electrode' || (kind && isVessel(kind));
    });
  if (acted) return acted;
  // A discharge tube is what is watched, even if a beaker happens to stand beside it.
  const order = kindsOf(items).has('cathode_tube') ? [...DISPLAYS, ...VESSELS] : [...VESSELS, ...DISPLAYS];
  return order.map((k) => items.find((i) => i.kind === k)?.id).find(Boolean) ?? null;
}

const WIDTH: Partial<Record<BenchKind, number>> = {
  glass_rod: 0.12,
  burner: 0.4,
  retort_stand: 0.5,
  stopwatch: 0.42,
  thermometer: 0.12,
  balance: 0.8,
  condenser: 0.3,
  power_supply: 0.72,
  electrode: 0.4,
  marked_paper: 0.7,
  colour_chart: 0.85,
  cathode_tube: 2.1,
  molecular_kit: 1.3,
  beam_balance: 1.35,
  barometer: 0.4,
  wire_loop: 0.14,
  tripod: 0.62,
  cobalt_glass: 0.36,
  weights: 0.5,
  test_strip: 0.22,
  delivery_tube: 0.5,
  magnet: 0.55,
  induction_coil: 0.68,
  switch: 0.36,
  metal_plate: 0.5,
  white_tile: 0.55,
  spatula: 0.12,
  tongs: 0.2,
  tube_holder: 0.2,
  clay_triangle: 0.42,
  hot_plate: 0.72,
  filter_paper: 0.38,
  wash_bottle: 0.36,
  weighing_boat: 0.36,
  gas_syringe: 0.85,
  stopper: 0.22,
  voltmeter: 0.44,
  ph_meter: 0.5,
};
const HEIGHT: Partial<Record<BenchKind, number>> = {
  glass_rod: 2,
  burner: 1.05,
  retort_stand: 3.9,
  stopwatch: 0.95,
  thermometer: 2.1,
  balance: 0.5,
  condenser: 2.3,
  power_supply: 0.95,
  electrode: 1.7,
  marked_paper: 0.03,
  colour_chart: 1.15,
  cathode_tube: 1.7,
  molecular_kit: 2.2,
  beam_balance: 1.5,
  barometer: 1.6,
  wire_loop: 1.5,
  tripod: 1.14,
  cobalt_glass: 0.9,
  weights: 0.5,
  test_strip: 0.9,
  delivery_tube: 1,
  dropper: 1.16,
  magnet: 0.32,
  induction_coil: 1.05,
  switch: 0.5,
  metal_plate: 1,
  white_tile: 0.06,
  spatula: 1.3,
  tongs: 1.5,
  tube_holder: 1.4,
  clay_triangle: 0.1,
  hot_plate: 0.42,
  filter_paper: 0.05,
  wash_bottle: 1.5,
  weighing_boat: 0.16,
  gas_syringe: 0.46,
  stopper: 0.34,
  voltmeter: 1.05,
  ph_meter: 1.25,
};
export const halfWidth = (kind: BenchKind) =>
  WIDTH[kind] ?? (isGlass(kind) ? profileOf(kind).radius + 0.04 : 0.4);
export const heightOf = (kind: BenchKind) =>
  HEIGHT[kind] ?? (isGlass(kind) ? profileOf(kind).height : 1);

/** What keeps an instrument upright at its own place on the bench. */
export const holderOf = (kind: BenchKind): 'rack' | 'block' | 'ring' | null =>
  kind === 'test_tube' || kind === 'boiling_tube'
    ? 'rack'
    : kind === 'separating_funnel'
      ? 'ring'
      : ['glass_rod', 'dropper', 'pipette', 'thermometer', 'wire_loop', 'test_strip', 'funnel', 'spatula', 'tongs', 'tube_holder'].includes(kind)
        ? 'block'
        : null;

/** Half the width of the bench the instruments may use. */
export const BENCH_HALF = 6.3;
type Place = { x: number; y: number; z: number; tilt: number; path?: readonly Vec3[]; grip?: Vec3 };

/** Top of the board at the back, and how far back it is. */
export const SHELF = { y: 2.45, z: -1.4 };
export const onShelf = (item: { y: number; z: number }) => item.y === SHELF.y && item.z === SHELF.z;
/** These belong on the bench itself: they are heavy, or need their own holder. */
const HEAVY: readonly BenchKind[] = ['water_bath', 'ice_bath', 'retort_stand', 'power_supply', 'separating_funnel', 'test_tube', 'boiling_tube', 'burner'];

/** What carries the current of a circuit; they go live and dead together. */
const ELECTRIC: readonly BenchKind[] = ['power_supply', 'switch', 'induction_coil'];

/** Fixed arrangements for connected apparatus; everything else is spread beside them. */
function rig(items: BenchSpec['items'], mainId: string | null, steps: readonly BenchStep[]) {
  const at = new Map<string, Place>();
  const decor: { id: string; kind: BenchKind; place: Place }[] = [];
  const find = (kind: BenchKind) => items.find((i) => i.kind === kind);
  const put = (kind: BenchKind, x: number, y = 0, z = 0, tilt = 0, path?: readonly Vec3[]) => {
    const item = find(kind);
    if (item && !at.has(item.id)) at.set(item.id, { x, y, z, tilt, ...(path ? { path } : {}) });
  };
  const hold = (x: number, grip: Vec3) => {
    const stand = find('retort_stand');
    if (stand && !at.has(stand.id)) at.set(stand.id, { x, y: 0, z: -0.45, tilt: 0, grip });
  };
  const has = (...kinds: BenchKind[]) => kinds.every((k) => find(k));
  if (has('cathode_tube') && ELECTRIC.some((k) => has(k))) {
    // Supply, switch and coil in the order the current takes them, then the tube.
    put('cathode_tube', 1.45);
    let x = -1.1;
    for (const kind of ['induction_coil', 'switch', 'power_supply'] as const)
      if (has(kind)) {
        put(kind, x - halfWidth(kind));
        x -= halfWidth(kind) * 2 + 0.28;
      }
  }
  if (has('boiling_tube', 'delivery_tube')) {
    const receiver: BenchKind = has('gas_collector') ? 'gas_collector' : 'test_tube';
    put('boiling_tube', -3.1, 0.95, 0, -1.25);
    hold(-4.3, [1.63, 2.09, -1.25]);
    put('burner', -3.55, -0.1);
    const inverted = receiver === 'gas_collector';
    const end: Vec3 = inverted ? [-0.2, 0.72, 0] : [-0.5, 0.75, 0];
    put(
      'delivery_tube',
      -1.3,
      0,
      0,
      0,
      inverted
        ? [[-2.2, 2.27, 0], [-1.85, 2.38, 0], [-1.5, 2.1, 0], [-1.45, 0.45, 0], [-0.9, 0.32, 0], [-0.24, 0.36, 0], end]
        : [[-2.2, 2.27, 0], [-1.7, 2.42, 0], [-0.9, 2.42, 0], [-0.52, 2.2, 0], end],
    );
    put(receiver, inverted ? -0.2 : -0.5, inverted ? 0.45 : 0, 0, inverted ? Math.PI : 0);
    if (inverted) put('water_bath', -0.2, 0, -0.02);
  } else if (has('gas_collector', 'beaker')) {
    put('gas_collector', 0, 0.22, 0, Math.PI);
    put('beaker', 0);
    hold(-1.15, [1.15, 1.75, 0]);
  }
  if (has('burette')) {
    const under = find('conical_flask') ?? items.find((i) => i.id === mainId);
    if (under) at.set(under.id, { x: 0, y: 0, z: 0, tilt: 0 });
    put('burette', 0, 1.52, 0);
    put('retort_stand', -1, 0, -0.45);
  }
  if (has('round_flask', 'condenser')) {
    put('round_flask', -2.6, 1.14);
    put('burner', -2.6);
    decor.push({ id: 'decor-tripod', kind: 'tripod', place: { x: -2.6, y: 0, z: 0, tilt: 0 } });
    put('condenser', -0.72, 1.3, 0, -2, [
      [-2.6, 2.75, 0],
      [-2.6, 3.06, 0],
      [-2.35, 3.16, 0],
      [-1.76, 2.9, 0],
    ]);
    put('beaker', 0.75);
  }
  if (has('crucible')) {
    put('crucible', 0, 1.14);
    put('clay_triangle', 0, 1.13);
    put('tripod', 0);
    put('burner', 0);
  }
  if (has('electrode', 'beaker')) {
    put('beaker', 0);
    put('electrode', 0, 0.16);
    put('power_supply', -2.1);
  }
  if (has('calorimeter')) put('calorimeter', 0);
  const titrated = has('burette', 'white_tile') ? find('conical_flask') : undefined;
  if (titrated && at.has(titrated.id)) {
    put('white_tile', 0, 0, 0.05);
    at.set(titrated.id, { x: 0, y: 0.05, z: 0, tilt: 0 });
  }
  if (has('beaker', 'marked_paper')) {
    put('marked_paper', 0, 0, 0.05);
    put('beaker', 0, 0.03);
  }
  // A vessel heated by a burner of its own needs something to stand on.
  const burner = find('burner');
  if (burner && !at.has(burner.id) && !has('wire_loop') && steps.some((s) => s.toolId === burner.id && s.targetId))
    decor.push({ id: 'decor-tripod', kind: 'tripod', place: { x: 99, y: 0, z: 0, tilt: 0 } });
  return { at, decor };
}

/** Groups of hand tools standing next to each other. */
export function standsOf(items: readonly { kind: BenchKind; x: number; y: number; z: number; tilt: number; decor?: boolean }[]): Stand[] {
  const held = items
    .filter((i) => !i.decor && holderOf(i.kind) === 'block' && i.y < 0.1 && Math.abs(i.tilt) < 0.1)
    .sort((a, b) => a.z - b.z || a.x - b.x);
  const stands: { left: number; right: number; z: number; slots: number[] }[] = [];
  for (const item of held) {
    const half = Math.min(0.2, Math.max(0.16, halfWidth(item.kind)));
    const last = stands.at(-1);
    if (last && last.z === item.z && item.x - last.slots.at(-1)! < 1) {
      last.right = item.x + half;
      last.slots.push(item.x);
    } else stands.push({ left: item.x - half, right: item.x + half, z: item.z, slots: [item.x] });
  }
  return stands;
}

/** Where something comes to rest on or in another instrument, from that instrument's place. */
const seatOn = (host: BenchKind, kind: BenchKind): Vec3 =>
  host === 'beam_balance'
    ? [-1.05, 0.58, 0.06]
    : host === 'balance'
      ? [0, 0.34, 0.01]
      : [0, heightOf(host) - (kind === 'stopper' ? 0.06 : 0.38), 0.01];

/** Where every instrument stands. Deterministic, so both views and every replay agree. */
export function arrange(spec: BenchSpec): { places: Map<string, Place>; decor: BenchItem[] } {
  const { at, decor } = rig(spec.items, spec.mainId, spec.steps);
  const mainKind = spec.items.find((i) => i.id === spec.mainId)?.kind;
  if (spec.mainId && !at.has(spec.mainId) && at.size === 0)
    at.set(spec.mainId, { x: 0, y: mainKind === 'separating_funnel' ? 0.72 : 0, z: 0, tilt: 0 });
  const kindOf = new Map(spec.items.map((i) => [i.id, i.kind]));
  let left = 0;
  let right = 0;
  for (const [id, place] of at) {
    const half = halfWidth(kindOf.get(id)!);
    left = Math.min(left, place.x - half);
    right = Math.max(right, place.x + half);
  }
  // In the order they are first used, so the next one is usually the nearest.
  const used = spec.steps.flatMap((s) => [s.toolId, s.targetId]);
  const standing = (kind: BenchKind) => (kind === 'separating_funnel' ? 0.72 : 0);
  const rest = spec.items
    .filter((i) => !at.has(i.id))
    .sort((a, b) => rank(used, a.id) - rank(used, b.id));
  const isTool = (kind: BenchKind) => holderOf(kind) === 'block';
  // Hand tools share one stand beside the apparatus; bottles, vessels and machines follow,
  // each on the side with more room.
  const tools = rest.filter((i) => isTool(i.kind));
  // What is not needed, or needed last, waits on the board at the back when the bench is full.
  const waiting = rest
    .filter((i) => !isTool(i.kind))
    .sort((a, b) => Number(HEAVY.includes(a.kind)) - Number(HEAVY.includes(b.kind)) || rank(used, b.id) - rank(used, a.id));
  const toolsLeft = -left <= right + 1;
  for (const [i, item] of tools.entries()) {
    const half = Math.max(halfWidth(item.kind) + 0.05, 0.19);
    const gap = i === 0 ? 0.42 : 0;
    const x = toolsLeft ? left - gap - half : right + gap + half;
    at.set(item.id, { x, y: 0, z: 0, tilt: 0 });
    if (toolsLeft) left = x - half;
    else right = x + half;
  }
  if (tools.length) {
    if (toolsLeft) left -= 0.1;
    else right += 0.1;
  }
  const spread = (items: readonly (typeof rest)[number][]) => {
    const found = new Map<string, Place>();
    let [l, r] = [left, right];
    for (const item of items) {
      const half = halfWidth(item.kind);
      // Racks are wider than the tube they hold.
      const gap = holderOf(item.kind) === 'rack' ? 0.46 : 0.28;
      const goRight = r <= -l;
      const x = goRight ? r + gap + half : l - gap - half;
      const other = goRight ? l - gap - half : r + gap + half;
      const spot = [x, other].find((v) => Math.abs(v) + half <= BENCH_HALF);
      if (spot === undefined) return null;
      found.set(item.id, { x: spot, y: standing(item.kind), z: 0, tilt: 0 });
      if (spot > 0) r = spot + half + gap - 0.28;
      else l = spot - half - gap + 0.28;
    }
    return found;
  };
  const shelved: typeof waiting = [];
  const free = () => rest.filter((i) => !isTool(i.kind) && !shelved.includes(i));
  let spots = spread(free());
  while (!spots) {
    shelved.push(waiting[shelved.length]!);
    spots = spread(free());
  }
  for (const [id, place] of spots) at.set(id, place);
  if (shelved.length) {
    // The board hangs where the instruments in front of it are lowest.
    const width = shelved.reduce((sum, i) => sum + halfWidth(i.kind) * 2 + 0.3, 0);
    const front = [...at].map(([id, p]) => ({ x: p.x, half: halfWidth(kindOf.get(id)!), top: p.y + heightOf(kindOf.get(id)!) }));
    const hidden = (from: number) =>
      front.reduce(
        (sum, f) => sum + Math.max(0, Math.min(f.x + f.half, from + width) - Math.max(f.x - f.half, from)) * Math.max(0, f.top - SHELF.y + 0.5),
        0,
      );
    let best = -width / 2;
    for (let x = -BENCH_HALF; x + width <= BENCH_HALF; x += 0.1) if (hidden(x) < hidden(best) - 1e-6) best = x;
    for (const item of shelved) {
      const half = halfWidth(item.kind) + 0.15;
      at.set(item.id, { x: best + half, y: SHELF.y, z: SHELF.z, tilt: 0 });
      best += half * 2;
    }
  }
  const burner = spec.items.find((i) => i.kind === 'burner');
  return {
    places: at,
    decor: decor.map((d) => ({
      id: d.id,
      kind: d.kind,
      label: '',
      ...d.place,
      x: d.place.x === 99 && burner ? at.get(burner.id)!.x : d.place.x,
      contents: EMPTY,
      data: {},
      decor: true,
    })),
  };
}
const rank = (used: readonly (string | null)[], id: string) => {
  const i = used.indexOf(id);
  return i < 0 ? used.length : i;
};

const dress = (contents: Contents, look: Appearance): Contents => ({
  ...contents,
  colour: look.colour,
  level: Math.max(contents.level, look.visual === 'coloured_gas' ? 0 : 0.3),
  solid:
    look.visual === 'precipitate'
      ? look.second
      : contents.solidForm === 'metal'
        ? contents.solid
        : null,
  solidForm: look.visual === 'precipitate' ? 'powder' : contents.solidForm,
  coating: look.visual === 'metal_coating' ? look.second : null,
  layer: look.visual === 'two_layers' ? look.second : null,
  gas: look.visual === 'coloured_gas' ? look.second : null,
  ring: look.visual === 'ring' ? look.second : null,
  mirror: look.visual === 'silver_mirror',
  cloudy: look.visual === 'cloudy',
  bubbles: look.visual === 'bubbles',
});

/** The bench after `done` accepted steps. */
export function sceneAfter(spec: BenchSpec, done: number): BenchScene {
  const { places, decor } = arrange(spec);
  const state = new Map<string, Contents>();
  const kindOf = new Map(spec.items.map((i) => [i.id, i.kind]));
  const reagent = (id: string) => spec.reagents?.[id] ?? WATER;
  const pouredFrom = new Set(
    spec.steps.filter((s) => s.targetId && ['pour', 'add'].includes(s.effect)).map((s) => s.toolId),
  );
  for (const item of spec.items) {
    let contents: Contents = { ...EMPTY, colour: reagent(item.id) };
    if (item.id === spec.mainId && spec.start) {
      const { colour, form } = spec.start;
      if (form === 'solution') contents = { ...contents, level: 0.3, colour };
      else if (form !== 'gas') contents = { ...contents, solid: colour, solidForm: form === 'metal' ? 'metal' : 'powder' };
    } else if (item.kind === 'reagent_bottle') contents = { ...contents, level: 0.78 };
    else if (item.kind === 'water_bath') contents = { ...contents, level: 0.72 };
    else if (item.kind === 'ice_bath') contents = { ...contents, level: 0.62 };
    else if (item.kind === 'watch_glass') contents = { ...contents, solid: reagent(item.id) };
    else if (item.kind === 'gas_collector') contents = { ...contents, level: 1 };
    else if (pouredFrom.has(item.id) && SOURCES.includes(item.kind) && item.kind !== 'funnel')
      contents = { ...contents, level: 0.62 };
    state.set(item.id, contents);
  }
  for (const [id, patch] of Object.entries(spec.begin ?? {})) state.set(id, { ...state.get(id)!, ...patch });
  const filled = spec.steps.some((s) => kindOf.get(s.targetId ?? '') === 'burette');
  const burette = spec.items.find((i) => i.kind === 'burette');
  if (burette && !filled) state.set(burette.id, { ...state.get(burette.id)!, level: 0.96 });
  // A beaker holding an inverted tube or electrodes is part of the rig and starts with water.
  const collector = spec.items.find((i) => i.kind === 'gas_collector');
  const beaker = spec.items.find((i) => i.kind === 'beaker');
  if (collector && beaker && !spec.items.some((i) => i.kind === 'delivery_tube'))
    state.set(beaker.id, { ...state.get(beaker.id)!, level: 0.55 });

  const change = (id: string, patch: Partial<Contents>) => {
    const old = state.get(id);
    if (old) state.set(id, { ...old, ...patch });
  };
  const lit = spec.items.some((i) => i.kind === 'wire_loop');
  const live = (on: boolean) => {
    for (const item of spec.items) if (ELECTRIC.includes(item.kind)) change(item.id, { on });
  };
  const seats = new Map<string, string>();
  /** Instruments held close to another one stay there until the end of the trial. */
  const near = new Map<string, string>();
  for (const step of spec.steps.slice(0, done)) {
    const target = step.targetId;
    const tool = state.get(step.toolId);
    const toolKind = kindOf.get(step.toolId)!;
    const burner = spec.items.find((i) => i.kind === 'burner');
    if (burner && (step.effect === 'cool' || (toolKind === 'burner' && !['heat', 'distil'].includes(step.effect))))
      change(burner.id, { flame: null });
    if (toolKind === 'burner' && ['heat', 'distil'].includes(step.effect))
      change(step.toolId, { flame: spec.flameColour ?? '#4aa8f0' });
    if (step.effect === 'switch_on' || step.effect === 'electrolyse') live(true);
    if (step.effect === 'switch_off') live(false);
    if (step.effect === 'place_near' && target) near.set(step.toolId, target);
    if (target && tool && ['pour', 'add', 'titrate'].includes(step.effect)) {
      const into = state.get(target)!;
      const small = step.effect !== 'pour';
      if (kindOf.get(target) === 'burette') change(target, { level: 0.96, colour: reagent(target) });
      else
        change(target, {
          level: Math.min(0.74, into.level + (small ? 0.06 : into.level ? 0.14 : 0.3)),
        });
      if (toolKind !== 'burette' || step.effect === 'titrate')
        change(step.toolId, {
          level: Math.max(0.08, tool.level - (step.effect === 'titrate' ? 0.3 : small ? 0.12 : 0.34)),
        });
    }
    if (toolKind === 'gas_collector' && collector) change(collector.id, { level: 0.62 });
    if (kindOf.get(target ?? '') === 'gas_collector' && ['heat', 'prepare'].includes(step.effect))
      change(target!, { level: 0.62 });
    if (step.effect === 'mix' && toolKind === 'volumetric_flask')
      change(step.toolId, { level: 0.82 });
    if (step.effect === 'mix' && toolKind === 'mortar')
      change(step.toolId, { solid: COLOURS.pale_brown });
    if (step.effect === 'weigh' && toolKind === 'balance') change(step.toolId, { on: true });
    if (step.effect === 'filter') change(step.toolId, { level: 0.35 });
    if (step.effect === 'distil') {
      const receiver = beaker?.id;
      if (receiver) change(receiver, { level: 0.4, cloudy: true });
    }
    if (step.effect === 'prepare' && !target && toolKind === 'stoppered_bottle')
      change(step.toolId, { level: 0.95 });
    if (step.appearance) {
      const vessel =
        [target, step.toolId].find((id) => {
          const kind = id && kindOf.get(id);
          return kind && (kind === 'electrode' || isVessel(kind)) && !(id === step.toolId && target && isVesselTarget(kindOf, target));
        }) ?? spec.mainId;
      if (vessel) change(vessel, dress(state.get(vessel)!, step.appearance));
    }
    for (const [id, host] of Object.entries(step.seat ?? {}))
      if (host) seats.set(id, host);
      else seats.delete(id);
    for (const [id, patch] of Object.entries(step.set ?? {})) change(id, patch);
  }
  if (spec.steps.length > 0 && done >= spec.steps.length) {
    const burner = spec.items.find((i) => i.kind === 'burner');
    if (burner && !lit) change(burner.id, { flame: null });
    // A tube that is never switched off in the instructions is left glowing, to be looked at.
    if (!spec.items.some((i) => i.kind === 'cathode_tube')) live(false);
    if (spec.mainId && spec.outcome)
      change(spec.mainId, dress(state.get(spec.mainId)!, spec.outcome));
  }
  const switches = spec.steps.some((s) => s.effect === 'switch_on' || s.effect === 'electrolyse');
  const powered = switches
    ? spec.items.some((i) => ELECTRIC.includes(i.kind) && state.get(i.id)!.on)
    : done > 0;
  const seen = spec.outcome?.visual;
  const field = [...near.keys()].some((id) => ['magnet', 'metal_plate'].includes(kindOf.get(id)!));
  const needsField = spec.steps.some((s) => s.effect === 'place_near');
  const tube: ItemData = {
    ...(seen === 'shadow' ? { tube: 'cross' } : seen === 'wheel_turns' ? { tube: 'paddle' } : {}),
    ...(seen === 'beam_bends' && (field || !needsField) ? { bend: -1 } : {}),
    ...(seen === 'glow' && spec.outcome?.second ? { glow: spec.outcome.second } : {}),
    ...(powered ? { display: 'on' } : {}),
  };
  const placeOf = (id: string): Place => {
    const own = places.get(id)!;
    const host = seats.get(id);
    if (host) {
      const under = places.get(host)!;
      const [dx, dy, dz] = seatOn(kindOf.get(host)!, kindOf.get(id)!);
      return { ...own, x: under.x + dx, y: under.y + dy, z: under.z + dz };
    }
    const target = near.get(id);
    if (!target) return own;
    const other = places.get(target)!;
    const row = [...near].filter(([, t]) => t === target).map(([tool]) => tool);
    return {
      ...own,
      x: other.x + (row.indexOf(id) - (row.length - 1) / 2) * 1.2,
      y: other.y + heightOf(kindOf.get(target)!) + 0.06,
      z: other.z,
    };
  };
  const items: BenchItem[] = spec.items.map((i) => ({
    id: i.id,
    kind: i.kind,
    label: i.label,
    ...placeOf(i.id),
    ...(seats.has(i.id) ? { on: seats.get(i.id)! } : {}),
    contents: state.get(i.id)!,
    data: { ...(i.kind === 'cathode_tube' ? tube : {}), ...i.data },
  }));
  const wires = wiring(items);
  const stands = standsOf(spec.items.map((i) => ({ ...places.get(i.id)!, kind: i.kind })));
  const shelved = spec.items.filter((i) => onShelf(places.get(i.id)!)).map((i) => ({ x: places.get(i.id)!.x, half: halfWidth(i.kind) + 0.12 }));
  const shelf = { left: Math.min(...shelved.map((s) => s.x - s.half)), right: Math.max(...shelved.map((s) => s.x + s.half)) };
  return { items: [...decor, ...items], ...(wires.length ? { wires } : {}), stands, ...(shelved.length ? { shelf } : {}) };
}

/** Terminals of each electrical instrument, from its own middle: towards the supply, towards the tube. */
const TERMINALS: Partial<Record<BenchKind, readonly [Vec3, Vec3]>> = {
  power_supply: [[-0.3, 0.24, 0.45], [0.02, 0.24, 0.45]],
  switch: [[-0.26, 0.16, 0.1], [0.26, 0.16, 0.1]],
  induction_coil: [[-0.52, 0.16, 0.3], [0.44, 1.02, 0]],
  cathode_tube: [[-2.22, 1.14, 0], [-1.34, 0.9, 0]],
};
/** Two leads from the supply or the meter to the electrodes, wherever they stand. */
function leadsTo(items: readonly BenchItem[]): Wire[] {
  const pair = items.find((i) => i.kind === 'electrode');
  const source = ['power_supply', 'voltmeter', 'ph_meter']
    .map((kind) => items.find((i) => i.kind === kind))
    .find(Boolean);
  if (!pair || !source) return [];
  const side = source.x < pair.x ? -1 : 1;
  const top = pair.y + heightOf('electrode') - 0.06;
  const front = source.kind === 'power_supply' ? 0.45 : 0.24;
  const low = source.kind === 'power_supply' ? 0.24 : 0.2;
  return [-1, 1].map((end) => {
    const from: Vec3 = [source.x + (end < 0 ? -0.3 : 0.02), source.y + low, source.z + front];
    const to: Vec3 = [pair.x + end * 0.2, top, pair.z];
    const lift = top + (end === side ? 0.24 : 0.5);
    return {
      colour: end < 0 ? '#c43b3b' : '#25313a',
      path: [from, [from[0] - side * 0.5, 0.06, front + 0.24], [pair.x + side * (end === side ? 0.5 : 0.35), lift, 0.15], to],
    };
  });
}
/** Connecting wires of a discharge-tube circuit: one lead through every part, one back. */
function wiring(items: readonly BenchItem[]): Wire[] {
  if (items.some((i) => i.kind === 'electrode')) return leadsTo(items);
  const parts = (['power_supply', 'switch', 'induction_coil', 'cathode_tube'] as const)
    .map((kind) => items.find((i) => i.kind === kind))
    .filter((i): i is BenchItem => Boolean(i));
  if (parts.length < 2 || parts.at(-1)!.kind !== 'cathode_tube') return [];
  const at = (item: BenchItem, end: 0 | 1): Vec3 => {
    const [x, y, z] = TERMINALS[item.kind]![end];
    return [item.x + x, item.y + y, item.z + z];
  };
  const lead = (a: Vec3, b: Vec3, sag: number, colour: string): Wire => ({
    colour,
    path: [a, [a[0] + (b[0] - a[0]) * 0.3, Math.max(0.05, Math.min(a[1], b[1]) - sag), (a[2] + b[2]) / 2 + 0.12], [a[0] + (b[0] - a[0]) * 0.75, Math.max(0.05, Math.min(a[1], b[1]) - sag * 0.6), (a[2] + b[2]) / 2 + 0.1], b],
  });
  const wires = parts.slice(1).map((part, i) => lead(at(parts[i]!, 1), at(part, 0), 0.14, '#c43b3b'));
  const source = parts.at(-2)!;
  const last = at(source, 1);
  wires.push(
    lead(source.kind === 'induction_coil' ? [source.x + 0.16, last[1], last[2]] : at(source, 0), at(parts.at(-1)!, 1), 0.3, '#25313a'),
  );
  if (source.kind === 'induction_coil' && parts.length > 2)
    wires.push(lead(at(parts[0]!, 0), [source.x - 0.3, source.y + 0.16, source.z + 0.34], 0.2, '#25313a'));
  return wires;
}
const isVesselTarget = (kinds: ReadonlyMap<string, BenchKind>, id: string) => {
  const kind = kinds.get(id);
  return kind !== undefined && (kind === 'electrode' || isVessel(kind));
};

/** The part of the bench that is in use, so the view can move in close. */
export interface Extent {
  left: number;
  right: number;
  top: number;
}
export function extentOf(scenes: readonly BenchScene[]): Extent {
  const items = scenes.flatMap((scene) => scene.items);
  const points = items.flatMap((i) => i.path ?? []);
  return {
    left: Math.min(-0.8, ...items.map((i) => i.x - halfWidth(i.kind)), ...points.map((p) => p[0])),
    right: Math.max(0.8, ...items.map((i) => i.x + halfWidth(i.kind)), ...points.map((p) => p[0])),
    top: Math.max(1.5, ...items.map((i) => i.y + heightOf(i.kind)), ...points.map((p) => p[1])),
  };
}

/**
 * Name labels below the instruments: each goes in the first row where it does not touch another
 * one. Null when they cannot all be shown, as on a phone; then only the one in use is named.
 */
export function labelRows(
  labels: readonly { id: string; x: number; width: number }[],
  gap: number,
  rows = 4,
): Map<string, number> | null {
  const placed: { left: number; right: number; row: number }[] = [];
  const found = new Map<string, number>();
  for (const { id, x, width } of [...labels].sort((a, b) => a.x - b.x)) {
    const box = { left: x - width / 2 - gap, right: x + width / 2 + gap };
    const row = Array.from({ length: rows }, (_, r) => r).find((r) =>
      placed.every((p) => p.row !== r || p.right <= box.left + gap || p.left + gap >= box.right),
    );
    if (row === undefined) return null;
    placed.push({ ...box, row });
    found.set(id, row);
  }
  return found;
}

/** Name of an instrument as written below it, with its reading when it shows one. */
export const nameOf = (item: BenchItem): string => {
  const reading = item.data.display && item.data.display !== 'on' ? `: ${item.data.display}` : '';
  return (item.label.length > 30 ? `${item.label.slice(0, 29)}…` : item.label) + reading;
};
/** Where the name of an instrument belongs, left to right. */
export const nameX = (item: BenchItem) => (item.path?.length ? item.path[Math.floor(item.path.length / 2)]![0] : item.x);
