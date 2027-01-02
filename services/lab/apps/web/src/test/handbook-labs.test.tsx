import { finishTrial, openTab, startPractical, tx } from './practical-helpers';
import { act, cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { calculateHandbook, handbookModels, initialHandbookRun } from '@vlab/simulation-core';
import { resources } from '../i18n';
import { makeStore, renderApp } from './helpers';

afterEach(cleanup);
const en = resources.en.translation;

describe('handbook model integration', () => {
  it('translates every model action, scope, setting and possible outcome', () => {
    const keys = new Set<string>();
    for (const model of handbookModels.values()) {
      keys.add(model.scopeKey);
      keys.add(`labs.method.${model.number}`);
      keys.add(`labs.precaution.${model.number}`);
      keys.add(`labs.graphic.${model.graphic}`);
      for (const id of model.steps) keys.add(`labs.action.${id}`);
      for (const control of model.controls) {
        keys.add(control.labelKey);
        for (const option of control.options ?? [control.initial]) {
          const inputs = { ...initialHandbookRun(model.number).inputs, [control.id]: option };
          if (model.number === 9 && inputs.medium === 'dilute_HCl') continue;
          const result = calculateHandbook(model.number, inputs);
          keys.add(result.observation);
          if (result.shape) keys.add(`labs.shape.${result.shape}`);
          for (const r of result.readings) keys.add(r.label);
          if (typeof option === 'string' && (option.includes('_') || /^[a-z]+$/.test(option)))
            keys.add(`labs.choice.${option}`);
        }
      }
    }
    for (const locale of ['en', 'si'] as const)
      for (const key of keys)
        expect(resources[locale].translation[key], `${locale}: ${key}`).toBeTruthy();
  });

  it.each([...handbookModels.keys()])(
    'completes practical %i on the guided bench without touching the Experiment 4 engine',
    async (number) => {
      const store = makeStore();
      const legacy = store.getState().engine;
      store.getState().openHandbookLab(number);
      const { user } = renderApp(store);
      await startPractical(user);
      await finishTrial(user);
      const run = store.getState().handbookLab.runs[number]!;
      expect(run.trials).toHaveLength(1);
      expect(run.step).toBe(handbookModels.get(number)!.steps.length);
      expect(store.getState().engine).toBe(legacy);
    },
  );

  it('labels synthetic calorimetry, keeps exact notes and prints them in the report', async () => {
    const store = makeStore();
    store.getState().openHandbookLab(7);
    const { user } = renderApp(store);
    await startPractical(user);
    expect((await openTab(user, 'guide')).getByText(en['labs.synthetic_notice']!)).toBeVisible();
    await finishTrial(user);
    const notes = await openTab(user, 'notes');
    await user.type(notes.getByLabelText(en['labs.notes']!), 'My exact text. සිංහල');
    await openTab(user, 'results');
    await user.click(screen.getByRole('button', { name: tx('practical.finish') }));
    expect(screen.getByText('My exact text. සිංහල')).toBeVisible();
    act(() => {
      store.getState().navigate('library');
      store.getState().openHandbookLab(7);
    });
    expect(store.getState().handbookLab.runs[7]!.notes).toBe('My exact text. සිංහල');
    expect(store.getState().handbookLab.runs[7]!.trials).toHaveLength(1);
  });
});
