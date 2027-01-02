/**
 * Equilibrium of one solution: acids and bases, complexes and precipitates together.
 * Deterministic bisection on well-behaved (monotonic) balances; no random numbers, no clock.
 * Amounts are mmol and volumes cm3, so mmol / cm3 is mol dm-3.
 */
import { ACIDS, COMPLEXES, KW, SOLIDS, type Amounts, type Complex, type Solid } from './data';

export type Totals = Record<string, number>;
const TINY = 1e-30;

export const addTo = (into: Totals, of: Amounts, n: number) => {
  for (const [id, count] of Object.entries(of)) into[id] = (into[id] ?? 0) + count * n;
  return into;
};

export interface Solution {
  ph: number;
  /** mol dm-3 of every dissolved species. */
  conc: Record<string, number>;
}

/**
 * Root of a falling or rising function between two bounds, by false position with a bisection
 * step whenever that stops helping. Same inputs, same steps, same answer.
 */
function root(f: (x: number) => number, low: number, high: number, within: number): number {
  let a = low;
  let b = high;
  let fa = f(a);
  let fb = f(b);
  if (fa === 0) return a;
  if (fb === 0) return b;
  if (fa > 0 === fb > 0) return Math.abs(fa) < Math.abs(fb) ? a : b;
  for (let i = 0; i < 80 && Math.abs(b - a) > within; i++) {
    const width = Math.abs(b - a);
    let x = i % 3 === 2 ? (a + b) / 2 : (a * fb - b * fa) / (fb - fa);
    const edge = Math.min(within * 0.4, width * 0.1);
    x = a < b ? Math.min(b - edge, Math.max(a + edge, x)) : Math.max(b + edge, Math.min(a - edge, x));
    const fx = f(x);
    if (fx === 0) return x;
    if (fx > 0 === fa > 0) {
      a = x;
      fa = fx;
      fb *= 0.5;
    } else {
      b = x;
      fb = fx;
      fa *= 0.5;
    }
  }
  return (a + b) / 2;
}
/** Evens out a balance that spans many powers of ten, keeping its sign. */
const flat = (v: number) => Math.asinh(v * 1e9);

interface Family { base: string; acids: readonly string[]; beta: number[] }
const FAMILIES: readonly Family[] = ACIDS.map(({ base, acids, ka }) => {
  let product = 1;
  return { base, acids, beta: ka.map((k) => (product /= k)) };
});
const familyOf = new Map(FAMILIES.map((f) => [f.base, f]));

/** Everything dissolved, from component totals (mmol) in `volume` cm3. */
export function speciate(totals: Totals, volume: number): Solution {
  const c = (id: string) => Math.max(0, totals[id] ?? 0) / volume;
  const families = FAMILIES.filter((f) => c(f.base) > 0);
  const complexes = COMPLEXES.filter((x) => c(x.metal) > 0 && (x.ligand === 'OH-' || c(x.ligand) > 0));
  const metals = [...new Set(complexes.map((x) => x.metal))].map((id) => ({ id, total: c(id), with: complexes.filter((x) => x.metal === id) }));
  const ligands = [...new Set(complexes.map((x) => x.ligand))].filter((id) => id !== 'OH-');
  const wanted = (totals['H+'] ?? 0) / volume;

  const free: Record<string, number> = {};
  const bound = (x: Complex) => x.beta * (free[x.ligand] ?? 0) ** x.n;
  const metalFree = (m: (typeof metals)[number]) => m.total / (1 + m.with.reduce((sum, x) => sum + bound(x), 0));
  const alpha = (base: string, h: number) => {
    const family = familyOf.get(base);
    return 1 + (family ? family.beta.reduce((sum, b, i) => sum + b * h ** (i + 1), 0) : 0);
  };
  const settleLigands = (h: number) => {
    free['OH-'] = KW / h;
    const rounds = ligands.length > 1 ? 4 : 1;
    for (let round = 0; round < rounds; round++)
      for (const id of ligands) {
        const a = alpha(id, h);
        const total = c(id);
        const mine = metals.filter((m) => m.with.some((x) => x.ligand === id));
        free[id] = Math.exp(
          root(
            (log) => {
              free[id] = Math.exp(log);
              let used = free[id] * a;
              for (const m of mine) {
                const metal = metalFree(m);
                for (const x of m.with) if (x.ligand === id) used += x.n * metal * bound(x);
              }
              return flat(used - total);
            },
            Math.log(TINY),
            Math.log(Math.max(TINY * 10, total / a)),
            1e-10,
          ),
        );
      }
  };
  const excess = (ph: number) => {
    const h = 10 ** -ph;
    settleLigands(h);
    let sum = h - KW / h;
    for (const f of families) {
      const base = free[f.base] ?? c(f.base) / alpha(f.base, h);
      sum += f.beta.reduce((s, b, i) => s + (i + 1) * b * h ** (i + 1), 0) * base;
    }
    for (const m of metals) {
      const metal = metalFree(m);
      for (const x of m.with) if (x.ligand === 'OH-') sum -= x.n * metal * bound(x);
    }
    return sum - wanted;
  };
  const ph = root((x) => flat(excess(x)), -1.2, 15.2, 1e-10);
  const h = 10 ** -ph;
  settleLigands(h);
  const conc: Record<string, number> = {};
  for (const id of Object.keys(totals)) if (id !== 'H+' && c(id) > 0) conc[id] = c(id);
  for (const f of families) {
    const base = free[f.base] ?? c(f.base) / alpha(f.base, h);
    conc[f.base] = base;
    f.acids.forEach((acid, i) => (conc[acid] = base * f.beta[i]! * h ** (i + 1)));
  }
  for (const id of ligands) conc[id] = free[id]!;
  for (const m of metals) {
    const metal = metalFree(m);
    conc[m.id] = metal;
    for (const x of m.with) conc[x.id] = metal * bound(x);
  }
  conc['H+'] = h;
  conc['OH-'] = KW / h;
  return { ph, conc };
}

/** Solubility product at a temperature, for the few solids whose change with heat is known. */
export const kspAt = (s: Solid, temperature: number) =>
  s.ksp * 10 ** ((s.hot ?? 0) * Math.min(1, Math.max(0, (temperature - 25) / 75)));

/** How far past saturation, as a power of ten. */
const saturation = (s: Solid, at: Solution, temperature: number) => {
  let log = -Math.log10(kspAt(s, temperature));
  for (const [id, n] of Object.entries(s.of)) {
    if (id === 'H+') log += n > 0 ? -n * at.ph : n * (at.ph - 14) * -1;
    else log += n * Math.log10(Math.max(TINY, at.conc[id] ?? 0));
  }
  return log;
};

const CARBONATE_IONS = new Set(SOLIDS.filter((s) => s.of['CO3^2-']).flatMap((s) => Object.keys(s.of)).filter((id) => id !== 'CO3^2-'));

export interface Mixture {
  /** Dissolved component totals, mmol. */
  dissolved: Totals;
  /** Precipitates, mmol. */
  solids: Record<string, number>;
  volume: number;
  temperature: number;
}

/** Brings precipitates and solution to balance. Returns new objects. */
export function balance(mix: Mixture): Mixture & { solution: Solution } {
  const dissolved = { ...mix.dissolved };
  const solids = { ...mix.solids };
  const total = (id: string) => (dissolved[id] ?? 0) + SOLIDS.reduce((sum, s) => sum + (s.of[id] ?? 0) * (solids[s.id] ?? 0), 0);
  const carbonate = total('CO3^2-');
  const candidates = SOLIDS.filter((s) => Object.entries(s.of).every(([id]) => id === 'H+' || total(id) > 1e-9)).map((s) => {
    // Divalent ions meeting carbonate are named as the carbonate, the convention of the
    // A/L references ("really a basic carbonate"); the hydroxide is then not formed as well.
    const ion = Object.keys(s.of).find((id) => id !== 'H+')!;
    const replaced = s.of['H+'] === -2 && ion !== 'Ag+' && CARBONATE_IONS.has(ion) && carbonate > total(ion) * 0.5;
    return { s, replaced };
  });
  let solution = speciate(dissolved, mix.volume);
  if (!candidates.length) return { ...mix, dissolved, solids, solution };
  for (const { s, replaced } of candidates)
    if (replaced && solids[s.id]) {
      addTo(dissolved, s.of, solids[s.id]!);
      solids[s.id] = 0;
    }
  const active = candidates.filter((x) => !x.replaced).map((x) => x.s);
  for (let sweep = 0; sweep < 24; sweep++) {
    let moved = 0;
    for (const s of active) {
      const have = solids[s.id] ?? 0;
      solution = speciate(dissolved, mix.volume);
      const now = saturation(s, solution, mix.temperature);
      if (Math.abs(now) < 1e-4 || (now < 0 && have <= 0)) continue;
      const low = now > 0 ? 0 : -have;
      const high = now > 0 ? Math.min(...Object.entries(s.of).filter(([id]) => id !== 'H+').map(([id, n]) => (dissolved[id] ?? 0) / n)) : 0;
      const at = (x: number) => saturation(s, speciate(addTo({ ...dissolved }, s.of, -x), mix.volume), mix.temperature);
      let step: number;
      if (now < 0 && at(-have) < 0) step = -have;
      else step = root(at, low, high, Math.max(1e-10, (high - low) * 1e-9));
      addTo(dissolved, s.of, -step);
      solids[s.id] = Math.max(0, have + step);
      moved = Math.max(moved, Math.abs(step));
    }
    if (moved < 1e-5) break;
  }
  for (const id of Object.keys(solids)) if (solids[id]! < 1e-7) delete solids[id];
  solution = speciate(dissolved, mix.volume);
  return { ...mix, dissolved, solids, solution };
}
