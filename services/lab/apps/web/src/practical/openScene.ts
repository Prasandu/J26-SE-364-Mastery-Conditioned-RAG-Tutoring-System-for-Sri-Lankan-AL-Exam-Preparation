/**
 * The open bench as a scene: where the vessels and the tool of the last action stand, and how
 * that action moves. What the liquid looks like comes only from the engine's `Look`.
 */
import { EMPTY, extentOf, type BenchEffect, type BenchItem, type BenchKind, type BenchScene, type BenchStep, type Contents, type Extent, type Vec3 } from './benchModel';
import { blendContents, clamp, ease, frameAt, mouthOf, type Frame } from './choreography';
import { isGlass, profileOf, surfaceOf } from './profiles';
import type { Look, VesselAction, VesselKind } from '../engine/localAdapter';

/** The vessels are drawn a little short of the brim when the engine calls them full. */
const TOP = 0.86;
export const contentsOf = (look: Look): Contents => ({
  ...EMPTY,
  level: look.level * TOP,
  colour: look.organic ?? look.colour,
  layer: look.organic ? look.colour : null,
  solid: look.metal?.colour ?? null,
  solidForm: look.metal ? 'metal' : 'powder',
  coating: look.metal ? look.coating : null,
  mirror: look.mirror,
  gas: look.gas,
  cloudy: false,
  bubbles: look.fizz > 0.02,
  mix: {
    depth: look.depth,
    cloud: look.cloud,
    bed: look.bed,
    fizz: look.fizz,
    boiling: look.boiling,
    metalLeft: look.metal?.left ?? 0,
    below: look.organicShare,
  },
});
/** At rest a precipitate has mostly settled and the last bubbles have gone. */
export const settled = (look: Look): Contents => {
  const c = contentsOf(look);
  return { ...c, bubbles: false, mix: { ...c.mix!, fizz: 0, cloud: look.cloud ? { ...look.cloud, amount: look.cloud.amount * 0.32 } : null } };
};

export interface Move {
  action: VesselAction;
  /** What the tool carries. */
  colour: string;
  form: 'liquid' | 'drops' | 'solid' | 'metal';
  /** Colour a test paper ends with. */
  strip?: string;
  /** Every stage the engine reported, oldest first. */
  looks: readonly Look[];
  from: Look;
}
const TOOL: Record<VesselAction['type'], (m: Move) => { kind: BenchKind; effect: BenchEffect }> = {
  add: ({ form }) =>
    form === 'liquid' ? { kind: 'reagent_bottle', effect: 'pour' } : form === 'drops' ? { kind: 'dropper', effect: 'add' } : { kind: form === 'metal' ? 'tongs' : 'spatula', effect: 'add' },
  heat: ({ action }) => {
    const to = action.type === 'heat' ? action.to : 'room';
    return to === 'ice' ? { kind: 'ice_bath', effect: 'cool' } : to === 'room' ? { kind: 'beaker', effect: 'cool' } : to === 'warm' ? { kind: 'water_bath', effect: 'heat' } : { kind: 'burner', effect: 'heat' };
  },
  bubble: () => ({ kind: 'delivery_tube', effect: 'add' }),
  test: ({ action }) => ({ kind: action.type === 'test' && action.test.endsWith('litmus') ? 'test_strip' : action.type === 'test' && action.test === 'limewater' ? 'dropper' : 'glass_rod', effect: 'observe' }),
  filter: () => ({ kind: 'filter_flask', effect: 'filter' }),
};
export const MAIN = 'vessel';
export const TOOL_ID = 'tool';

export interface Standing {
  kind: VesselKind;
  look: Look;
  label: string;
}
const item = (id: string, kind: BenchKind, label: string, x: number, contents: Contents, more: Partial<BenchItem> = {}): BenchItem => ({ id, kind, label, x, y: 0, z: 0, tilt: 0, contents, data: {}, ...more });
const deepIn = (kind: VesselKind) => (profileOf(kind).liquid[0] + 0.12);

/** The bench between actions. The used vessel is in the middle; the others wait on the left. */
export function standing(vessels: readonly Standing[], active: number, move: Move | null, toolLabel: string): BenchScene {
  const now = vessels[active]!;
  const main = item(MAIN, now.kind, now.label, 0, settled(now.look));
  const others = vessels.flatMap((v, i) => (i === active ? [] : [{ v, i }])).map(({ v, i }, k) => item(`vessel-${i}`, v.kind, v.label, -1.55 - k * 1.35, settled(v.look), { z: -0.5 }));
  const items = [...others, main];
  if (move) {
    const { kind } = TOOL[move.action.type](move);
    const heats = move.action.type === 'heat';
    const tool = item(TOOL_ID, kind, toolLabel, heats ? 1.9 : 1.3, { ...EMPTY, level: isGlass(kind) ? 0.66 : 0, colour: move.colour }, {
      ...(kind === 'filter_flask' ? { contents: EMPTY } : {}),
      ...(kind === 'test_strip' && move.strip ? { data: { strip: move.strip } } : {}),
      ...(kind === 'delivery_tube' ? { path: tubing(now.kind) } : {}),
    });
    items.push(tool);
    if (kind === 'burner') items.unshift(item('tripod', 'tripod', '', 1.9, EMPTY, { decor: true }));
  }
  return { items };
}
const tubing = (kind: VesselKind): Vec3[] => {
  const top = profileOf(kind).height + 0.35;
  return [[1.7, 0.7, 0], [1.5, top, 0], [0.5, top + 0.1, 0], [0.04, top - 0.1, 0], [0.03, deepIn(kind), 0]];
};

/** One frame of an action: the tool's movement, with the vessel following the engine's stages. */
export function openFrame(before: BenchScene, after: BenchScene, move: Move, progress: number): Frame {
  // The first two thirds are the action; the rest is the mixture coming to rest.
  const act = clamp(progress / 0.66);
  const rest = ease((progress - 0.66) / 0.34);
  const { effect } = TOOL[move.action.type](move);
  const step: BenchStep = { id: 'now', toolId: TOOL_ID, targetId: MAIN, effect, appearance: null };
  // frameAt moves things between two scenes that hold the same items.
  const start: BenchScene = { items: after.items.map((i) => before.items.find((b) => b.id === i.id && b.kind === i.kind) ?? i) };
  const frame = frameAt(start, after, step, Math.min(act, 0.9999));
  const stages = [move.from, ...move.looks];
  const at = clamp((act - 0.34) / 0.6) * (stages.length - 1);
  const k = Math.min(stages.length - 2, Math.floor(at));
  const a = contentsOf(stages[k]!);
  const b = contentsOf(stages[k + 1]!);
  const t = at - k;
  const mixA = a.mix!;
  const mixB = b.mix!;
  const between = (x: number, y: number) => x + (y - x) * t;
  const layerOf = (p: typeof mixA.cloud, q: typeof mixA.cloud) => (p || q ? { colour: (q ?? p)!.colour, amount: between(p?.amount ?? 0, q?.amount ?? 0) } : null);
  const started = at > 0;
  const live: Contents = {
    ...blendContents(a, b, t),
    mix: {
      depth: between(mixA.depth, mixB.depth),
      cloud: layerOf(mixA.cloud, mixB.cloud),
      bed: layerOf(mixA.bed, mixB.bed),
      fizz: started ? Math.max(mixB.fizz, mixA.fizz * (1 - t)) : 0,
      boiling: mixB.boiling && started,
      metalLeft: between(mixA.metalLeft, mixB.metalLeft),
      below: mixB.below,
    },
  };
  const calm = settled(move.looks.at(-1)!);
  const fizz = Math.max(...move.looks.map((l) => l.fizz));
  const contents: Contents =
    rest <= 0
      ? live
      : {
          ...calm,
          mix: {
            ...calm.mix!,
            fizz: fizz * (1 - rest),
            cloud: move.looks.at(-1)!.cloud ? { ...move.looks.at(-1)!.cloud!, amount: move.looks.at(-1)!.cloud!.amount * (1 - 0.68 * rest) } : null,
          },
        };
  const scene: BenchScene = { ...frame.scene, items: frame.scene.items.map((i) => (i.id === MAIN ? { ...i, contents } : i.id === TOOL_ID && i.kind === 'burner' ? { ...i, contents: { ...i.contents, flame: act < 0.95 ? '#5aa9ff' : null } } : i)) };
  const effects = act >= 0.9999 ? [] : [...frame.effects];
  const vessel = scene.items.find((i) => i.id === MAIN)!;
  if (move.action.type === 'bubble' && act < 0.95) {
    effects.length = 0;
    contents.mix = { ...contents.mix!, fizz: 0.28 };
  }
  // Gas that is given off drifts out of the mouth.
  const last = move.looks.at(-1)!;
  if (started && fizz > 0.1 && rest < 0.9) {
    const mouth = mouthOf(vessel);
    effects.push({ type: 'gas', from: mouth, to: [mouth[0] + 0.15, mouth[1] + 0.8, mouth[2]], colour: last.gas ?? '#f3f9fc' });
  }
  return { scene, effects };
}
export const openDuration = (move: Move) => (move.action.type === 'heat' ? 4600 : move.action.type === 'test' ? 2400 : 4200);

export const openExtent = (scene: BenchScene): Extent => {
  const e = extentOf([scene]);
  return { left: Math.min(e.left, -1.5), right: Math.max(e.right, 2.2), top: Math.max(e.top, 2.3) };
};
/** Where a close-up looks: the middle of what is in the vessel. */
export const closeUp = (vessel: Standing): Vec3 => {
  const profile = profileOf(vessel.kind);
  return [0, Math.max(0.5, surfaceOf(profile, vessel.look.level * TOP) * 0.75), 0];
};
