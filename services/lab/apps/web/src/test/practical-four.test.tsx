import { cleanup, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { handbookPractice } from '../engine/localAdapter';
import { resources } from '../i18n';
import { makeStore, renderApp } from './helpers';
import { finishTrial, startPractical, tx } from './practical-helpers';

afterEach(cleanup);

const open = () => {
  const store = makeStore();
  store.getState().openHandbookLab(4);
  return renderApp(store);
};
const choose = async (user: ReturnType<typeof open>['user'], key: string, value: string) => {
  const box = screen.getByLabelText(new RegExp(`^${tx(key)}`));
  if (box.tagName === 'SELECT') await user.selectOptions(box, value);
  else {
    await user.clear(box);
    await user.type(box, `${value}{Enter}`);
  }
};
const result = () => document.querySelector('.practical-mistakes');

describe('practical 4 on the same bench as the others', () => {
  it('guided: each decision waits for the student, and the right ones end without a mistake', async () => {
    const { user, store } = open();
    await startPractical(user);
    const act = () => screen.getByRole('button', { name: tx('practical.do_step') });
    await user.click(act());
    // Weighing the solid needs a mass: nothing is filled in for the student.
    expect(act()).toBeDisabled();
    expect(screen.getByText(tx('practical.need_help')).closest('details')).not.toHaveAttribute('open');
    await finishTrial(user);
    expect(result()).toHaveAttribute('data-mistakes', '0');
    expect(screen.getByText(tx('practical.to_improve_none'))).toBeVisible();
    expect(store.getState().handbookLab.runs[4]!.result!.mistakes).toEqual([]);
  }, 20_000);

  it('guided: wrong choices are carried out, and the report says what to do better', async () => {
    const { user, store } = open();
    await startPractical(user);
    const wrong: Record<string, [string, string]> = {
      weigh_solid: ['labs.input.solute_mass', '20'],
      add_some_water: ['labs.input.water', 'tap'],
      adjust_to_mark: ['labs.input.eye', 'eye_above'],
    };
    const { steps } = handbookPractice.models.get(4)!;
    for (const id of steps) {
      if (wrong[id]) await choose(user, ...wrong[id]);
      else {
        const answer = screen.queryByRole('button', { name: tx('practical.use_answer'), hidden: true });
        if (answer) await user.click(answer);
      }
      await user.click(screen.getByRole('button', { name: tx('practical.do_step') }));
    }
    expect(store.getState().handbookLab.runs[4]!.result!.mistakes).toEqual(
      expect.arrayContaining(['mass_out_of_tolerance', 'tap_water_used', 'eye_level_incorrect']),
    );
    const list = within(result() as HTMLElement).getAllByRole('listitem');
    expect(list).toHaveLength(store.getState().handbookLab.runs[4]!.result!.mistakes!.length);
    for (const row of list) expect(row.textContent).not.toMatch(/[a-z]+_[a-z]+|labs\./);
  }, 20_000);

  it('on my own: the choices are there, without the help', async () => {
    const { user } = open();
    await startPractical(user, 'manual');
    expect(screen.queryByText(tx('practical.need_help'))).toBeNull();
    expect(screen.queryByRole('button', { name: tx('practical.use_answer'), hidden: true })).toBeNull();
  });

  it('watching runs to the end by itself and leaves the student\u2019s own work alone', async () => {
    const { user, store } = open();
    await user.click(await screen.findByRole('radio', { name: new RegExp(`^${tx('practical.mode.automatic')}`) }));
    await user.click(screen.getByRole('button', { name: tx('practical.start') }));
    const next = screen.getByRole('button', { name: tx('practical.next') });
    for (let i = 0; i < handbookPractice.models.get(4)!.steps.length; i++) await user.click(next);
    expect(screen.getByRole('button', { name: tx('practical.try_yourself') })).toBeVisible();
    expect(result()).toHaveAttribute('data-mistakes', '0');
    expect(store.getState().handbookLab.runs[4]!.step).toBe(0);
  });

  it('every step of practicals 1 to 20 says in a sentence what to do, in both languages', () => {
    for (const locale of ['en', 'si'] as const) {
      const text = resources[locale].translation;
      for (const [n, model] of handbookPractice.models)
        for (const id of model.steps) {
          const how = text[`labs.how.${n}.${id}`] ?? text[`labs.how.${id}`];
          expect(how?.length ?? 0, `${locale} ${n} ${id}`).toBeGreaterThan(15);
        }
    }
  });
});
