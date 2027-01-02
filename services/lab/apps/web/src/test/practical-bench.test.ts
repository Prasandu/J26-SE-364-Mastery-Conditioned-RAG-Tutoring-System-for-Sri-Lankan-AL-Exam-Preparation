import { describe, expect, it } from 'vitest';
import { handbookPractice, teachingPractice } from '../engine/localAdapter';
import { createI18n } from '../i18n';
import { BENCH_HALF, SHELF, extentOf, halfWidth, heightOf, onShelf, sceneAfter } from '../practical/benchModel';
import { frameAt } from '../practical/choreography';
import { handbookPractical, teachingPractical, type Practical } from '../practical/practical';

const { t } = createI18n();
const all = [
  ...[...handbookPractice.models.keys()].map((n) => handbookPractical(n, t, 'en')!),
  ...teachingPractice.bundled.map((d) => teachingPractical(d, t, 'en')),
].map((p) => [p.number, p as unknown as Practical<unknown>] as const);

/** Things that belong under or on each other. */
const STACKED = [['burner', 'tripod'], ['beaker', 'marked_paper'], ['conical_flask', 'marked_paper']];

describe('the shared bench draws every practical', () => {
  it.each(all)('practical %i: instruments, movement and values hold together', (_, practical) => {
    const { bench, steps, setup } = practical.moment(practical.create());
    expect(steps.length).toBeGreaterThan(1);
    const ids = bench.items.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const step of steps) expect(ids, step.title).toContain(step.toolId);
    for (const field of setup) expect(field.label, field.id).not.toMatch(/^[a-z]+(\.[a-z_0-9]+)+$/);

    const scenes = [0, ...steps.keys()].map((i) => sceneAfter(bench, i));
    const extent = extentOf(scenes);
    expect(extent.left).toBeGreaterThan(-BENCH_HALF - 1);
    expect(extent.right).toBeLessThan(BENCH_HALF + 1);
    for (let i = 1; i <= steps.length; i++) {
      const before = sceneAfter(bench, i - 1);
      const after = sceneAfter(bench, i);
      for (const at of [0, 0.3, 0.6, 0.999]) {
        const frame = frameAt(before, after, bench.steps[i - 1]!, at);
        expect(frame.scene.items).toHaveLength(after.items.length);
        for (const item of frame.scene.items)
          for (const value of [item.x, item.y, item.z, item.tilt, item.contents.level])
            expect(Number.isFinite(value), `${item.id} step ${i}`).toBe(true);
      }
    }
  });

  it.each(all)('practical %i: instruments standing in front do not overlap', (_, practical) => {
    const items = sceneAfter(practical.moment(practical.create()).bench, 0).items.filter(
      (i) => !i.decor && !i.path && Math.abs(i.z) < 0.3 && i.y < 0.05 && Math.abs(i.tilt) < 0.1,
    );
    for (const a of items)
      for (const b of items)
        if (
          !STACKED.some((pair) => pair.includes(a.kind) && pair.includes(b.kind)) &&
          a.id < b.id && Math.abs(a.z - b.z) < 0.2
        )
          expect(
            Math.abs(a.x - b.x) + 0.35,
            `${a.id} and ${b.id}`,
          ).toBeGreaterThan(Math.min(halfWidth(a.kind), halfWidth(b.kind)));
  });

  it.each(all)('practical %i: waiting instruments stand side by side on one board, hand tools in one stand', (_, practical) => {
    const scene = sceneAfter(practical.moment(practical.create()).bench, 0);
    const waiting = scene.items.filter(onShelf).sort((a, b) => a.x - b.x);
    expect(Boolean(scene.shelf)).toBe(waiting.length > 0);
    for (const [i, item] of waiting.entries()) {
      expect(item.x - halfWidth(item.kind)).toBeGreaterThanOrEqual(scene.shelf!.left);
      expect(item.x + halfWidth(item.kind)).toBeLessThanOrEqual(scene.shelf!.right);
      const next = waiting[i + 1];
      if (next) expect(next.x - item.x).toBeGreaterThanOrEqual(halfWidth(item.kind) + halfWidth(next.kind));
    }
    // Nothing is left half hidden behind the others, as in a second row on the bench.
    for (const item of scene.items)
      if (!item.decor && !onShelf(item)) expect(item.z, item.id).toBeGreaterThan(-0.5);
    expect(SHELF.y).toBeGreaterThan(2);
    expect(scene.stands!.length).toBeLessThanOrEqual(1);
  });

  it.each(all)('practical %i: a clamp holds the tube it is there for', (_, practical) => {
    const { items } = sceneAfter(practical.moment(practical.create()).bench, 0);
    const stand = items.find((i) => i.grip);
    const tube = items.find((i) => i.kind === 'boiling_tube' && Math.abs(i.tilt) > 1) ?? items.find((i) => i.kind === 'gas_collector');
    expect(Boolean(stand)).toBe(Boolean(tube && items.some((i) => i.kind === 'retort_stand')));
    if (!stand || !tube) return;
    const middle = tube.y + heightOf(tube.kind) / 2;
    const [x, y] = [stand.x + stand.grip![0] - tube.x, stand.grip![1] - middle];
    const along = -x * Math.sin(tube.tilt) + y * Math.cos(tube.tilt);
    const across = x * Math.cos(tube.tilt) + y * Math.sin(tube.tilt);
    expect(Math.abs(across)).toBeLessThan(0.05);
    expect(Math.abs(along)).toBeLessThan(heightOf(tube.kind) / 2);
  });
});
