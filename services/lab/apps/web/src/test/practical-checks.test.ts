import { describe, expect, it } from 'vitest';
import { INSTRUMENTS, teachingIssues } from '@vlab/contracts';
import checks from '../../../../content/validation/practical-checks.v1.json';
import { handbookPractice, teachingPractice } from '../engine/localAdapter';
import { createI18n } from '../i18n';
import { handbookPractical, teachingPractical } from '../practical/practical';

/** Every built-in practical against its printed equipment and the facts from outside sources. */
interface Fact {
  text: string;
  source: number;
  at?: {
    inputs?: Record<string, string | number>;
    sampleId?: string;
    testId?: string;
    stepId?: string;
  };
  observation?: string;
  colours?: string[];
  solids?: string[];
  visuals?: string[];
  shape?: string;
  says?: string;
  reading?: { label: string; min: number; max: number };
  trend?: 'slower_when_dilute' | 'order';
  order?: number;
  match?: { all: string[]; not?: string };
  difference?: string;
}
interface Entry {
  experimentNumber: number;
  title: string;
  sources: { title: string; url: string }[];
  equipment: { printed: string; kind?: string; notShown?: string }[];
  facts: Fact[];
}
const { t } = createI18n();
const entries = checks.practicals as Entry[];
const drawable = new Set<string>(INSTRUMENTS.keys());
const definitionOf = (n: number) =>
  teachingPractice.bundled.find((d) => d.experimentNumber === n);

function benchKinds(n: number): Set<string> {
  const d = definitionOf(n);
  if (d) {
    const practical = teachingPractical(d, t, 'en');
    return new Set(practical.moment(practical.create()).bench.items.map((i) => i.kind));
  }
  const practical = handbookPractical(n, t, 'en')!;
  return new Set(practical.moment(practical.create()).bench.items.map((i) => i.kind));
}

function check(n: number, fact: Fact) {
  const d = definitionOf(n);
  const at = fact.at!;
  if (!d) {
    const inputs = { ...handbookPractice.create(n).inputs, ...at.inputs };
    const result = handbookPractice.preview(n, inputs);
    if (fact.observation) expect(result.observation, fact.text).toBe(fact.observation);
    if (fact.shape) expect(result.shape, fact.text).toBe(fact.shape);
    if (fact.reading) {
      const value = result.readings.find((r) => r.label === fact.reading!.label)?.value;
      expect(value, fact.text).toBeGreaterThanOrEqual(fact.reading.min);
      expect(value, fact.text).toBeLessThanOrEqual(fact.reading.max);
    }
    return;
  }
  const test = d.tests.find((x) => x.id === at.testId)!;
  if (fact.trend) {
    const c = test.concentrationsMolDm3 ?? d.concentrationsMolDm3;
    const times = test.simulatedTimesS!;
    for (let i = 1; i < c.length; i++)
      expect((c[i]! - c[i - 1]!) * (times[i]! - times[i - 1]!), fact.text).toBeLessThan(0);
    if (fact.order) {
      const order = Math.log(times.at(-1)! / times[0]!) / Math.log(c[0]! / c.at(-1)!);
      expect(Math.abs(order - fact.order), `${fact.text} (found ${order})`).toBeLessThan(0.15);
    }
    return;
  }
  const outcome = d.outcomes.find((o) => o.sampleId === at.sampleId && o.testId === at.testId);
  const look = at.stepId ? test.steps.find((s) => s.id === at.stepId)?.appearance : outcome;
  expect(look, fact.text).toBeTruthy();
  if (fact.colours) expect(fact.colours, fact.text).toContain(look!.solutionColour);
  if (fact.solids) expect(fact.solids, fact.text).toContain(look!.precipitateColour);
  if (fact.visuals) expect(fact.visuals, fact.text).toContain(look!.visual);
  if (fact.says) expect(outcome!.observation.en).toMatch(new RegExp(fact.says, 'i'));
}

describe('every practical has its equipment and agrees with its sources', () => {
  it('covers all 45 practicals, each with a source', () => {
    expect(entries.map((e) => e.experimentNumber)).toEqual(Array.from({ length: 45 }, (_, i) => i + 1));
    for (const e of entries) {
      if (e.experimentNumber !== 4) {
        const d = definitionOf(e.experimentNumber);
        expect(e.title).toBe(d?.title.en ?? handbookPractical(e.experimentNumber, t, 'en')!.title);
      }
      expect(e.sources.length, `${e.experimentNumber}`).toBeGreaterThan(0);
      for (const s of e.sources) expect(s.url).toMatch(/^https:\/\//);
      for (const f of e.facts) expect(e.sources[f.source], f.text).toBeDefined();
    }
    // Practical 4 is worked out by the full engine, which has its own tests.
    expect(entries.filter((e) => !e.facts.length).map((e) => e.experimentNumber)).toEqual([4]);
  });

  it('refuses an instrument that cannot do its step, and a result nothing can show', () => {
    const good = teachingPractice.bundled[0]!;
    expect(teachingIssues(good)).toEqual([]);
    const poured = structuredClone(good) as unknown as {
      apparatus: { id: string; kind: string }[];
      outcomes: { visual: string }[];
      tests: { steps: { apparatusId: string; effect: string }[] }[];
    };
    poured.tests[0]!.steps[1]!.effect = 'cool'; // "cooling" with a dropper
    expect(teachingIssues(poured as never)).toContain('instrument_action');
    const shadow = structuredClone(good) as unknown as typeof poured;
    shadow.outcomes[0]!.visual = 'shadow'; // no cathode ray tube on the bench
    expect(teachingIssues(shadow as never)).toContain('visual_instrument');
  });

  it.each(entries.map((e) => [e.experimentNumber, e] as const))(
    'practical %i: printed equipment is on the bench',
    (n, entry) => {
      const kinds = benchKinds(n);
      for (const row of entry.equipment) {
        if (row.notShown) continue;
        expect(drawable, row.printed).toContain(row.kind);
        expect([...kinds], `${n}: ${row.printed}`).toContain(row.kind);
      }
    },
  );

  it.each(entries.filter((e) => e.facts.length).map((e) => [e.experimentNumber, e] as const))(
    'practical %i: shows what its sources describe',
    (n, entry) => {
      for (const fact of entry.facts) if (fact.at) check(n, fact);
    },
  );
});
