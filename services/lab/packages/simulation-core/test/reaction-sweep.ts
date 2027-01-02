import { describe, expect, it } from 'vitest';
import { imbalance, REAGENTS, replayVessel, type VesselAction } from '../src/reactions';

const balanced = (from: object, to: object) => imbalance(from as Record<string, number>, to as Record<string, number>);
const add = (reagent: string, amount: number): VesselAction => ({ type: 'add', reagent, amount });
const mix = (...actions: VesselAction[]) => replayVessel('boiling_tube', actions);

/** `[Cu(NH₃)₄]²⁺(aq)` → `Cu(NH3)4^2+`, so the equations students read can be checked. */
const plain = (text: string) =>
  text.replace(/\((aq|s|g|l)\)$/, '').replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080)).replace(/[[\]]/g, '')
    .replace(/[⁰¹²³⁴⁵⁶⁺⁻]+$/, (c) => { const t = [...c].map((x) => '⁰¹²³⁴⁵⁶⁺⁻'.indexOf(x)).map((i) => (i === 7 ? '+' : i === 8 ? '-' : String(i))).join(''); return t.length > 1 ? `^${t}` : t; });
const readSide = (text: string) => Object.fromEntries(text.split(' + ').map((part) => { const [, n, f] = /^(\d*)(.+)$/.exec(part)!; return [plain(f!), Number(n || 1)]; }));

/** One of four parts of the sweep; each part is its own file so that they run side by side. */
export const sweep = (part: number) => describe(`any two things on the shelf, part ${part + 1} of 4`, () => {
  const shelf = REAGENTS.filter((x) => !x.indicator && !['metal_na', 'metal_k'].includes(x.id));
  it('gives a finite, balanced result', { timeout: 60_000 }, () => {
    shelf.forEach((a, i) => {
      if (i % 4 !== part) return;
      // Every reagent meets a spread of the others; over the four parts all of them take part.
      for (let j = i % 3; j < shelf.length; j += 3) {
        const b = shelf[j]!;
        const one = (x: (typeof shelf)[number]) => add(x.id, x.drops ? 3 : x.strengths ? 5 : 0.1);
        const o = mix(add('water', 2), one(a), one(b));
        if (o.error) continue;
        const where = `${a.id} + ${b.id}`;
        expect([where, Number.isFinite(o.ph)]).toEqual([where, true]);
        for (const look of o.looks) expect([where, /^#[0-9a-f]{6}$/.test(look.colour)]).toEqual([where, true]);
        for (const n of Object.values(o.state.solids)) expect(n).toBeGreaterThanOrEqual(0);
        for (const e of o.equations) {
          const [from, to] = e.text.split(/ [→⇌] /);
          expect([where, e.text, balanced(readSide(from!), readSide(to!))]).toEqual([where, e.text, {}]);
        }
      }
    });
  });
});
