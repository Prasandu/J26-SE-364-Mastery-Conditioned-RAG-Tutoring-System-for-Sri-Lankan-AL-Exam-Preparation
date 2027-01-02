/** Movement of one accepted step: pure functions of progress 0–1, used by both laboratories. */
import {
  halfWidth,
  heightOf,
  type BenchItem,
  type BenchScene,
  type BenchStep,
  type Contents,
  type Vec3,
} from './benchModel';
import { isGlass, profileOf, surfaceOf } from './profiles';

export interface Effect {
  type: 'stream' | 'drops' | 'steam' | 'frost' | 'glow' | 'gas' | 'sparks';
  from: Vec3;
  to: Vec3;
  colour: string;
}
export interface Frame {
  scene: BenchScene;
  effects: readonly Effect[];
}

export const clamp = (v: number) => Math.min(1, Math.max(0, v));
export const ease = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
export const blend = (a: string, b: string, t: number): string =>
  a === b || t <= 0
    ? a
    : t >= 1
      ? b
      : `#${[0, 1, 2]
          .map((i) => Math.round(lerp(channel(a, i), channel(b, i), t)).toString(16).padStart(2, '0'))
          .join('')}`;

const STILL = { depth: 0.5, bed: null, fizz: 0, boiling: false, metalLeft: 1, below: 0.5 } as const;
export const blendContents = (a: Contents, b: Contents, t: number): Contents => {
  const wet = a.level >= 0.02;
  const falls = b.solid && b.solidForm === 'powder' && !a.solid && b.level > 0.05 ? b.solid : null;
  return {
    // Things that appear (solid, layer, gas) switch over half-way; levels and colours glide.
    ...(t < 0.5 ? a : b),
    level: lerp(a.level, b.level, t),
    colour: wet ? blend(a.colour, b.colour, t) : b.colour,
    ...(wet && a.colour !== b.colour && t > 0 && t < 1 ? { flow: { from: a.colour, to: b.colour, t } } : {}),
    // A precipitate clouds the whole liquid before it settles.
    ...(falls && t > 0 && t < 1 ? { mix: { ...STILL, cloud: { colour: falls, amount: Math.sin(Math.PI * t) * 0.85 } } } : {}),
  };
};

/** Top opening of an item, wherever it has been moved or turned to. */
export function mouthOf(item: BenchItem): Vec3 {
  const half = heightOf(item.kind) / 2;
  return [
    item.x - Math.sin(item.tilt) * half,
    item.y + half + Math.cos(item.tilt) * half,
    item.z,
  ];
}
const surfacePoint = (item: BenchItem): Vec3 => {
  const y = isGlass(item.kind) ? surfaceOf(profileOf(item.kind), item.contents.level) : 0.1;
  return [item.x, item.y + Math.min(y, heightOf(item.kind)), item.z];
};
/** Base position that puts the opening of a tilted item at a point. */
const withMouthAt = (item: BenchItem, mouth: Vec3, tilt: number) => {
  const half = heightOf(item.kind) / 2;
  return {
    x: mouth[0] + Math.sin(tilt) * half,
    y: mouth[1] - Math.cos(tilt) * half - half,
    z: mouth[2],
    tilt,
  };
};
type Pose = { x: number; y: number; z: number; tilt: number };
const between = (a: Pose, b: Pose, t: number, lift = 0): Pose => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t) + Math.sin(Math.PI * t) * lift,
  z: lerp(a.z, b.z, t),
  tilt: lerp(a.tilt, b.tilt, t),
});

const VERTICAL = new Set(['dropper', 'pipette', 'glass_rod', 'thermometer', 'test_strip', 'wire_loop', 'funnel', 'spatula', 'tongs', 'tube_holder']);

export function frameAt(
  before: BenchScene,
  after: BenchScene,
  step: BenchStep,
  progress: number,
): Frame {
  const p = clamp(progress);
  const change = ease((p - 0.34) / 0.42);
  const items = new Map(
    after.items.map((item) => {
      const old = before.items.find((i) => i.id === item.id) ?? item;
      const contents = blendContents(old.contents, item.contents, change);
      if (old.on === item.on) return [item.id, { ...item, contents }];
      // Put on or taken off another instrument: before the action, or after it when it was needed.
      const t = ease(item.id === step.targetId && old.on ? (p - 0.8) / 0.2 : p / 0.3);
      return [item.id, { ...item, contents, ...between(old, item, t, 0.5) }];
    }),
  );
  const effects: Effect[] = [];
  /** What stands on an instrument goes along when that instrument is moved. */
  const follow = () => {
    for (const item of items.values()) {
      const host = item.on ? items.get(item.on) : undefined;
      const rest = item.on ? after.items.find((i) => i.id === item.on) : undefined;
      if (!host || !rest || p < 0.3 || (host.x === rest.x && host.y === rest.y && host.tilt === rest.tilt)) continue;
      const turn = host.tilt - rest.tilt;
      const middle = heightOf(host.kind) / 2;
      const half = heightOf(item.kind) / 2;
      const [dx, dy] = [item.x - rest.x, item.y + half - rest.y - middle];
      items.set(item.id, {
        ...item,
        x: host.x + dx * Math.cos(turn) - dy * Math.sin(turn),
        y: host.y + middle + dx * Math.sin(turn) + dy * Math.cos(turn) - half,
        tilt: item.tilt + turn,
      });
    }
  };
  const done = (): Frame => (follow(), {
    scene: {
      ...(after.stands ? { stands: after.stands } : {}), ...(after.wires ? { wires: after.wires } : {}), items: [...items.values()] },
    effects,
  });
  if (p >= 1) return { scene: after, effects };
  const tool = items.get(step.toolId);
  const target = step.targetId ? items.get(step.targetId) : undefined;
  if (!tool) return done();
  const approach = ease(p / 0.3);
  const leave = ease((p - 0.8) / 0.2);
  const acting = p > 0.3 && p < 0.8;
  const beat = clamp((p - 0.3) / 0.5);
  const side = tool.x >= (target?.x ?? 0) ? 1 : -1;
  const move = (item: BenchItem, to: Pose, lift = 0.5) => {
    // From where it was to where it is left, which may not be the same place.
    const from = before.items.find((i) => i.id === item.id) ?? item;
    const end = after.items.find((i) => i.id === item.id) ?? item;
    const pose = p < 0.8 ? between(from, to, approach, lift) : between(to, end, leave, lift);
    items.set(item.id, { ...item, ...pose });
    return { ...item, ...pose };
  };
  const glow = (item: BenchItem) => {
    if (acting)
      effects.push({
        type: 'glow',
        from: [item.x, item.y + heightOf(item.kind) / 2, item.z],
        to: [halfWidth(item.kind), heightOf(item.kind) / 2, 0],
        colour: '#ffd766',
      });
  };

  switch (step.effect) {
    case 'add':
    case 'pour':
    case 'prepare': {
      if (!target || tool.path || tool.kind === 'electrode' || tool.kind === 'power_supply') {
        if (tool.path && target && acting) {
          const end = tool.path.at(-1)!;
          effects.push({ type: 'gas', from: end, to: surfacePoint(target), colour: target.contents.gas ?? '#e9f6fb' });
        }
        glow(target ?? tool);
        return done();
      }
      const opening = mouthOf(target);
      if (VERTICAL.has(tool.kind)) {
        const deep = tool.kind === 'funnel' ? -0.36 : tool.kind === 'pipette' ? -0.3 : 0.12;
        const at = move(tool, { x: opening[0], y: opening[1] + deep, z: opening[2] + 0.02, tilt: 0 });
        if (acting)
          effects.push({
            type: tool.kind === 'pipette' || tool.kind === 'funnel' ? 'stream' : 'drops',
            from: [at.x, at.y + 0.02, at.z],
            to: surfacePoint(target),
            colour: tool.kind === 'funnel' ? target.contents.colour : tool.contents.colour,
          });
        return done();
      }
      const tilt = side * lerp(1.15, 1.62, beat);
      const lip: Vec3 = [opening[0] + side * 0.1, opening[1] + 0.34, opening[2] + 0.02];
      const at = move(tool, withMouthAt(tool, lip, p < 0.3 ? side * 1.15 : tilt));
      const powder = before.items.find((i) => i.id === tool.id)?.contents;
      if (acting && powder?.solid && powder.solidForm === 'powder' && powder.level < 0.02)
        effects.push({ type: 'drops', from: mouthOf(at), to: surfacePoint(target), colour: powder.solid });
      else if (acting && at.contents.level > 0.02)
        effects.push({ type: 'stream', from: mouthOf(at), to: surfacePoint(target), colour: tool.contents.colour });
      return done();
    }
    case 'titrate': {
      if (target) {
        const swirl = acting ? Math.sin(beat * Math.PI * 12) * 0.05 : 0;
        items.set(target.id, { ...target, x: target.x + swirl });
        if (p > 0.08 && p < 0.9)
          effects.push({
            type: 'drops',
            from: [tool.x, tool.y, tool.z],
            to: surfacePoint({ ...target, x: target.x + swirl }),
            colour: tool.contents.colour,
          });
      }
      return done();
    }
    case 'mix': {
      const wave = Math.sin(beat * Math.PI * 10);
      if (target && VERTICAL.has(tool.kind)) {
        const opening = mouthOf(target);
        const reach = target.y + 0.12;
        move(
          tool,
          {
            x: target.x + (acting ? wave * 0.1 : 0),
            y: reach,
            z: opening[2] + (acting ? Math.cos(beat * Math.PI * 10) * 0.06 : 0),
            tilt: acting ? wave * 0.07 : 0,
          },
          Math.max(0.6, heightOf(target.kind)),
        );
      } else if (tool.kind === 'mortar') {
        items.set(tool.id, { ...tool, x: tool.x + (acting ? wave * 0.04 : 0) });
        glow(tool);
      } else {
        // A closed flask is turned right over; an open one is only swirled.
        const closed = [...items.values()].some((i) => i.on === tool.id && i.kind === 'stopper');
        move(tool, { x: tool.x, y: tool.y + (closed ? 1 : 0.7), z: tool.z, tilt: acting ? (closed ? Math.sin(beat * Math.PI * 6) * 1.9 : wave * 0.5) : 0 }, 0);
      }
      return done();
    }
    case 'heat':
    case 'cool': {
      const bath = tool.kind === 'water_bath' || tool.kind === 'ice_bath' || tool.kind === 'beaker';
      if (target && bath) {
        // The vessel stands in the bath while it changes, then comes back to its place.
        move(target, { x: tool.x, y: tool.y + 0.14, z: tool.z + 0.01, tilt: 0 }, 1);
        if (acting)
          effects.push({
            type: step.effect === 'cool' ? 'frost' : 'steam',
            from: [tool.x, tool.y + heightOf(tool.kind), tool.z],
            to: [halfWidth(tool.kind), 1, 0],
            colour: step.effect === 'cool' ? '#d9f1ff' : '#ffffff',
          });
      } else if (target && tool.kind === 'burner') {
        const above = Math.abs(target.x - tool.x) < 0.9 && target.y > 0.5;
        if (!above)
          move(target, {
            x: tool.x,
            y: target.kind === 'wire_loop' ? 1.2 : 1.16,
            z: tool.z + 0.01,
            tilt: target.kind === 'wire_loop' ? -0.9 : 0,
          });
        if (acting)
          effects.push({
            type: 'steam',
            from: [tool.x, 1.2 + heightOf(target.kind), tool.z],
            to: [0.3, 1, 0],
            colour: '#ffffff',
          });
      } else glow(target ?? tool);
      return done();
    }
    case 'weigh': {
      if (target) {
        const end = after.items.find((i) => i.id === target.id)!;
        move(target, end.on === tool.id ? { x: end.x, y: end.y, z: end.z, tilt: 0 } : { x: tool.x, y: tool.y + 0.34, z: tool.z + 0.01, tilt: 0 }, 1.1);
      }
      else glow(tool);
      return done();
    }
    case 'separate': {
      const run = tool.contents;
      if (acting)
        effects.push({ type: 'stream', from: [tool.x, tool.y, tool.z], to: [tool.x, tool.y - 0.4, tool.z], colour: run.colour });
      glow(tool);
      return done();
    }
    case 'filter': {
      if (target) {
        const opening = mouthOf(tool);
        const way = target.x >= tool.x ? 1 : -1;
        const at = move(target, withMouthAt(target, [opening[0] + way * 0.1, opening[1] + 0.4, opening[2] + 0.02], way * 1.4));
        if (acting)
          effects.push({ type: 'stream', from: mouthOf(at), to: surfacePoint(tool), colour: target.contents.colour });
      } else glow(tool);
      return done();
    }
    case 'electrolyse': {
      if (acting && target)
        effects.push({
          type: 'sparks',
          from: mouthOf(tool),
          to: mouthOf(target),
          colour: '#7fd4ff',
        });
      glow(target ?? tool);
      return done();
    }
    case 'switch_on':
    case 'switch_off': {
      glow(target ?? tool);
      if (step.effect === 'switch_on' && acting && target && tool.kind !== 'switch')
        effects.push({ type: 'sparks', from: mouthOf(tool), to: mouthOf(target), colour: '#7fd4ff' });
      return done();
    }
    case 'place_near': {
      // Carried across and left there: the next steps look at what it does.
      const old = before.items.find((i) => i.id === tool.id) ?? tool;
      const pose = between(old, tool, ease(p / 0.7), 0.8);
      items.set(tool.id, { ...tool, ...pose });
      if (p > 0.7) glow(target ?? tool);
      return done();
    }
    case 'distil': {
      const receiver = [...items.values()].find((i) => i.kind === 'beaker');
      const condenser = [...items.values()].find((i) => i.kind === 'condenser');
      if (condenser && receiver && p > 0.15)
        effects.push(
          { type: 'gas', from: target ? mouthOf(target) : mouthOf(tool), to: [condenser.x, condenser.y + 1.2, condenser.z], colour: '#eef7fb' },
          { type: 'drops', from: [receiver.x, mouthOf(receiver)[1] + 0.2, receiver.z], to: surfacePoint(receiver), colour: '#e9eef0' },
        );
      return done();
    }
    case 'measure':
      if (target && VERTICAL.has(tool.kind)) {
        const opening = mouthOf(target);
        move(tool, { x: opening[0] + 0.05, y: target.y + 0.2, z: opening[2], tilt: 0 }, 1);
      } else glow(tool);
      return done();
    case 'observe':
      if (target && VERTICAL.has(tool.kind)) {
        const opening = mouthOf(target);
        move(tool, { x: opening[0], y: opening[1] + 0.1, z: opening[2], tilt: 0 }, 0.5);
      }
      glow(target ?? tool);
      return done();
  }
}

/** How long a step plays, in milliseconds. */
export const stepDuration = (step: BenchStep) =>
  ({ titrate: 3600, distil: 3600, mix: 2600, heat: 3000, cool: 3000, electrolyse: 3200, observe: 1500, measure: 1600 })[
    step.effect as string
  ] ?? 2400;
