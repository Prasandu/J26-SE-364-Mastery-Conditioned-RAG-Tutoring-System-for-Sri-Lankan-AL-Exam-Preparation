import { describe, expect, it } from 'vitest';
import { initialHandbookRun, solutionKit, transitionHandbook, type HandbookAction } from '../src';
import { ctx } from './helpers';

const kit = solutionKit(ctx);
const right = Object.fromEntries(kit.model.controls.map((c) => [c.id, c.answer!]));
const value = (inputs: Record<string, string | number>, id: string) =>
  kit.calculate(inputs).readings.find((r) => r.label === `labs.reading.${id}`)?.value;

describe('Experiment 4 on the shared bench', () => {
  it('gives the handbook solution when every choice is right', () => {
    const result = kit.calculate(right);
    expect(result.mistakes).toEqual([]);
    expect(result.observation).toBe('labs.observation.solution_ready');
    expect(value(right, 'solute_in_flask')).toBeCloseTo(26.5, 9);
    expect(value(right, 'solution_volume')).toBeCloseTo(250, 9);
    expect(value(right, 'solution_concentration')).toBeCloseTo(1, 9);
    expect(value(right, 'concentration_error')).toBeCloseTo(0, 9);
  });

  it.each([
    [{ solute_mass: 20 }, 'mass_out_of_tolerance', -1],
    [{ flask: '500' }, 'wrong_flask_capacity', -1],
    [{ flask: '100' }, 'wrong_flask_capacity', 1],
    [{ rinse: 'rinse_none' }, 'watch_glass_not_rinsed', -1],
    [{ rinse: 'rinse_none' }, 'funnel_not_rinsed', -1],
    [{ water: 'tap' }, 'tap_water_used', 0],
    [{ eye: 'eye_above' }, 'eye_level_incorrect', -1],
    [{ eye: 'eye_below' }, 'eye_level_incorrect', 1],
    [{ inversions: '1' }, 'insufficient_mixing', 0],
    [{ label_name: 'NaCl' }, 'label_incorrect', 0],
    [{ label_concentration: 2 }, 'label_incorrect', 0],
  ] as const)('%o is reported as %s', (change, mistake, direction) => {
    const inputs = { ...right, ...change };
    expect(kit.calculate(inputs).mistakes).toContain(mistake);
    expect(Math.sign(Number(value(inputs, 'concentration_error')!.toFixed(6)))).toBe(direction);
  });

  it('waits for the choice a step needs, and asks again in the next trial', () => {
    let run = initialHandbookRun(4, kit.model);
    const act = (action: HandbookAction) => {
      const next = transitionHandbook(run, action, run.sequence, kit);
      run = next.state;
      return next.accepted ? null : next.error;
    };
    expect(act({ type: 'safety', value: true })).toBeNull();
    for (const [i, id] of kit.model.steps.entries()) {
      const needed = kit.model.controls.filter((c) => c.liveAt?.includes(i));
      if (needed.length) expect(act({ type: 'step', id })).toBe('choice_needed');
      for (const c of needed) expect(act({ type: 'input', id: c.id, value: c.answer! })).toBeNull();
      expect(act({ type: 'step', id })).toBeNull();
    }
    expect(run.result?.mistakes).toEqual([]);
    expect(act({ type: 'record' })).toBeNull();
    expect(act({ type: 'next_trial' })).toBeNull();
    expect(Object.values(run.inputs).every((v) => v === '')).toBe(true);
    expect(run.trials).toHaveLength(1);
  });

  it('refuses a mass outside the limits', () => {
    let run = initialHandbookRun(4, kit.model);
    run = transitionHandbook(run, { type: 'safety', value: true }, 0, kit).state;
    run = transitionHandbook(run, { type: 'step', id: 'weigh_watch_glass' }, 1, kit).state;
    const next = transitionHandbook(run, { type: 'input', id: 'solute_mass', value: -3 }, 2, kit);
    expect(next.accepted).toBe(false);
  });
});
