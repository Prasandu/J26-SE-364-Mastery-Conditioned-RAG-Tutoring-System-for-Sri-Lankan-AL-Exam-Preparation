import { describe, expect, it } from 'vitest';
import handbook21to30 from '../../../content/experiments/teaching/handbook21-30.v1.json';
import handbook31to45 from '../../../content/experiments/teaching/handbook31-45.v1.json';
import {
  initialTeachingRun,
  parseTeachingDefinition,
  projectTeaching,
  transitionTeaching,
  calculateKinetics,
  calculateTeachingResults,
  simulatedReading,
  simulatedTimes,
  teachingConcentrations,
  teachingReadings,
  type TeachingAction,
  type TeachingRun,
} from '../src/teaching';
const definitions = [...handbook21to30, ...handbook31to45].map(parseTeachingDefinition);
const apply = (d: (typeof definitions)[number], s: TeachingRun, a: TeachingAction) => {
  const result = transitionTeaching(d, s, a, s.sequence);
  if (!result.accepted) throw new Error(String(result.error));
  return result.state;
};
describe('declarative simulations 21–45', () => {
  it('validates every definition and exact source page identity', () => {
    expect(definitions.map((d) => d.experimentNumber)).toEqual(
      Array.from({ length: 25 }, (_, i) => i + 21),
    );
    for (const d of definitions) {
      expect(d.sources[0]!.pdfPages.length).toBeGreaterThan(0);
      expect(d.sources[0]!.sha256).toBe(
        '1d32553317439d992adccc75ba905f98e35b87536607362736f175722ab9fcbe',
      );
      expect(d.translationStatus).toBe('draft');
      for (const a of d.apparatus) expect(a.label.si).toBeTruthy();
    }
  });
  it.each(definitions)(
    '$id runs every sample/test combination and records replayable results',
    (d) => {
      for (const sample of d.samples)
        for (const test of d.tests) {
          let s = initialTeachingRun(d);
          s = apply(d, s, { type: 'safety', value: true });
          s = apply(d, s, { type: 'select', sampleId: sample.id, testId: test.id });
          if (test.temperatureRangeC)
            s = apply(d, s, { type: 'temperature', value: test.temperatureRangeC[0] });
          for (const c of d.template === 'fixed_volume_kinetics'
            ? teachingConcentrations(d, test.id)
            : [])
            s = apply(d, s, { type: 'measurement', concentration: c, time: 100 / c });
          for (const reading of teachingReadings(d, test.id))
            s = apply(d, s, {
              type: 'reading',
              id: reading.id,
              value: simulatedReading(d, s, reading.id)!,
            });
          for (const step of test.steps)
            s = apply(d, s, { type: 'step', stepId: step.id, apparatusId: step.apparatusId });
          const p = projectTeaching(d, s);
          expect(p.finished).toBe(true);
          expect(d.template === 'fixed_volume_kinetics' ? p.kinetics : p.outcome).not.toBeNull();
          s = apply(d, s, { type: 'record' });
          s = apply(d, s, { type: 'notes', value: 'Exact notes\nසිංහල' });
          s = apply(d, s, { type: 'finish' });
          let replay = initialTeachingRun(d);
          for (const e of JSON.parse(JSON.stringify(s.events)) as TeachingRun['events'])
            replay = apply(d, replay, e.action);
          expect(replay).toEqual(s);
        }
    },
  );
  it('blocks safety, wrong tools, stale state and cold-bath violations', () => {
    const d = definitions[8]!;
    let s = initialTeachingRun(d);
    const step = d.tests[0]!.steps[0]!;
    const action: TeachingAction = { type: 'step', stepId: step.id, apparatusId: step.apparatusId };
    expect(transitionTeaching(d, s, action, 0).error).toBe('safety');
    s = apply(d, s, { type: 'safety', value: true });
    expect(transitionTeaching(d, s, action, 0).error).toBe('sequence');
    expect(transitionTeaching(d, s, { ...action, apparatusId: 'dropper' }, s.sequence).error).toBe(
      'instrument',
    );
    expect(transitionTeaching(d, s, action, s.sequence).error).toBe('temperature');
    s = apply(d, s, { type: 'temperature', value: 12 });
    expect(transitionTeaching(d, s, action, s.sequence).error).toBe('temperature');
    expect(s.step).toBe(0);
    const rejected = transitionTeaching(d, s, action, s.sequence);
    expect(rejected.state.events.at(-1)).toMatchObject({ accepted: false, error: 'temperature' });
    s = apply(d, s, { type: 'temperature', value: 2 });
    for (const next of d.tests[0]!.steps)
      s = apply(d, s, { type: 'step', stepId: next.id, apparatusId: next.apparatusId });
    s = apply(d, s, { type: 'temperature', value: 12 });
    expect(transitionTeaching(d, s, { type: 'record' }, s.sequence).error).toBe('temperature');
  });
  it('has no default kinetics measurements and derives order only from entered data', () => {
    const d = definitions[9]!;
    expect(initialTeachingRun(d).measurements).toEqual({});
    expect(calculateKinetics(d.concentrationsMolDm3, {})).toBeNull();
    const own = Object.fromEntries(d.concentrationsMolDm3.map((c) => [String(c), 100 / c ** 1.5]));
    expect(calculateKinetics(d.concentrationsMolDm3, own)!.order).toBeCloseTo(1.5, 10);
    expect(calculateKinetics(d.concentrationsMolDm3, own)!.rSquared).toBeCloseTo(1, 10);
    own['1'] = 0;
    expect(calculateKinetics(d.concentrationsMolDm3, own)).toBeNull();
  });
  it('projects sourced intermediate appearances without inventing kinetic curves', () => {
    const d = definitions[3]!;
    let s = apply(d, initialTeachingRun(d), { type: 'safety', value: true });
    for (const step of d.tests[0]!.steps.slice(0, 2))
      s = apply(d, s, { type: 'step', stepId: step.id, apparatusId: step.apparatusId });
    expect(projectTeaching(d, s).scene.solutionColour).toBe('orange');
    expect(projectTeaching(d, s).outcome).toBeNull();
    for (const step of d.tests[0]!.steps.slice(2))
      s = apply(d, s, { type: 'step', stepId: step.id, apparatusId: step.apparatusId });
    expect(projectTeaching(d, s).scene.solutionColour).toBe(d.outcomes[0]!.solutionColour);
    const invalid = structuredClone(d);
    invalid.tests[0]!.steps[1]!.appearance!.sourceIndexes = [999];
    expect(() => parseTeachingDefinition(invalid)).toThrow('outcome_source');
  });
  it('rejects missing outcomes, dangling sources, unsupported instruments and scripts', () => {
    const d = definitions[0]!;
    expect(() => parseTeachingDefinition({ ...d, outcomes: [] })).toThrow('missing_outcome');
    expect(() =>
      parseTeachingDefinition({
        ...d,
        outcomes: [{ ...d.outcomes[0], sourceIndexes: [99] }, ...d.outcomes.slice(1)],
      }),
    ).toThrow('outcome_source');
    expect(() => parseTeachingDefinition({ ...d, script: 'alert(1)' })).toThrow();
    expect(() =>
      parseTeachingDefinition({ ...d, apparatus: [{ ...d.apparatus[0], kind: 'unknown' }] }),
    ).toThrow();
  });
});

describe('instrument readings and calculated results', () => {
  const byNumber = (n: number) => definitions.find((d) => d.experimentNumber === n)!;
  const titration = byNumber(36);

  it('refuses a step until its readings are entered, and readings outside the scale', () => {
    let s = apply(titration, initialTeachingRun(titration), { type: 'safety', value: true });
    const needed = titration.readings!.find((r) => r.stepId === titration.tests[0]!.steps.find(
      (step) => titration.readings!.some((x) => x.stepId === step.id),
    )!.id)!;
    while (projectTeaching(titration, s).nextStep!.id !== needed.stepId) {
      const step = projectTeaching(titration, s).nextStep!;
      s = apply(titration, s, { type: 'step', stepId: step.id, apparatusId: step.apparatusId });
    }
    const step = projectTeaching(titration, s).nextStep!;
    const act = { type: 'step', stepId: step.id, apparatusId: step.apparatusId } as const;
    expect(transitionTeaching(titration, s, act, s.sequence).error).toBe('reading');
    expect(
      transitionTeaching(
        titration,
        s,
        { type: 'reading', id: needed.id, value: needed.max + 1 },
        s.sequence,
      ).error,
    ).toBe('reading');
    expect(
      transitionTeaching(titration, s, { type: 'reading', id: 'nope', value: 1 }, s.sequence).error,
    ).toBe('reading');
  });

  it('gives every result of every practical a finite value from its simulated readings', () => {
    for (const d of definitions)
      for (const sample of d.samples) {
        const readings = Object.fromEntries(
          (d.readings ?? []).map((r) => [
            r.id,
            simulatedReading(d, { sampleId: sample.id, trials: [] }, r.id)!,
          ]),
        );
        const expected = (d.results ?? []).filter(
          (r) => !r.sampleIds || r.sampleIds.includes(sample.id),
        );
        const got = calculateTeachingResults(d, sample.id, readings);
        expect(got.map((r) => r.id), `${d.id}/${sample.id}`).toEqual(expected.map((r) => r.id));
      }
  });

  it('varies repeat trials by one scale division and replays the same numbers', () => {
    const r = titration.readings!.find((x) => x.simulated[0]!.value !== 0)!;
    const sampleId = titration.samples[0]!.id;
    const trial = { sampleId } as TeachingRun['trials'][number];
    const first = simulatedReading(titration, { sampleId, trials: [] }, r.id)!;
    const second = simulatedReading(titration, { sampleId, trials: [trial] }, r.id)!;
    expect(Math.abs(second - first)).toBeCloseTo(10 ** -r.decimals, 6);
    expect(simulatedReading(titration, { sampleId, trials: [trial] }, r.id)).toBe(second);
  });

  it('reproduces the documented order of each simulated kinetics series', () => {
    const orders = Object.fromEntries(
      definitions.flatMap((d) =>
        d.tests.flatMap((t) => {
          const times = simulatedTimes(d, t.id);
          return times
            ? [[`${d.experimentNumber}/${t.id}`, calculateKinetics(teachingConcentrations(d, t.id), times)!.order]]
            : [];
        }),
      ),
    );
    expect(orders).toMatchInlineSnapshot(`
      {
        "30/fixed_volume": 0.9894546449150855,
        "31/vary_acid": 0.0751713877858964,
        "31/vary_thiosulfate": 0.9900399800202323,
        "32/vary_iodide": 2.003177670042957,
        "32/vary_iron": 0.9901054691128633,
      }
    `);
  });
});
