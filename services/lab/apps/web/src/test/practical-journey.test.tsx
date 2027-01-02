import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import preparation from '../../../../content/library/handbook-preparation.v1.json';
import handbook from '../../../../content/library/handbook-first20.v1.json';
import { handbookPractice, teachingPractice } from '../engine/localAdapter';
import { PRACTICE_KEY, keepPractice, restorePractice } from '../store/practiceStorage';
import { makeStore, renderApp } from './helpers';
import { finishTrial, openTab, startPractical, tx } from './practical-helpers';

afterEach(cleanup);

describe('complete practical journeys', () => {
  it('covers every non-4 practical with source-linked, bilingual preparation and reflection', () => {
    expect(preparation.documentSha256).toBe(handbook.documentSha256);
    expect(preparation.translationStatus.si).toBe('draft');
    expect(preparation.entries.map((e) => e.experimentNumber)).toEqual([
      // Number 4 keeps its questions in its own experiment definition.
      ...[...handbookPractice.models.keys()].filter((n) => n !== 4),
    ]);
    for (const e of preparation.entries) {
      const source = handbook.entries.find((x) => x.experimentNumber === e.experimentNumber)!;
      expect(e.preLabPdfPage).toBe(source.pdfPage);
      expect(e.postLabPdfPage).toBe(source.pdfPageEnd);
      for (const prompt of [...e.preLab, ...e.postLab]) {
        expect(prompt.en.length).toBeGreaterThan(15);
        expect(prompt.si).toMatch(/[\u0d80-\u0dff]/);
      }
    }
    for (const d of teachingPractice.bundled) {
      expect(d.preLab.length).toBeGreaterThan(0);
      expect(d.postLab.length).toBeGreaterThan(0);
    }
  });

  it('asks only for the precautions before starting; preparation questions are optional', async () => {
    const store = makeStore();
    store.getState().openHandbookLab(1);
    const { user } = renderApp(store);
    const start = await screen.findByRole('button', { name: tx('practical.start') });
    expect(start).toBeDisabled();
    await user.click(screen.getByText(tx('practical.before_you_start')));
    for (const field of screen.getAllByRole('textbox'))
      fireEvent.change(field, { target: { value: 'My reasoning.' } });
    expect(start).toBeDisabled();
    expect(store.getState().handbookLab.runs[1]!.sequence).toBe(0);
    await user.click(screen.getByRole('checkbox'));
    await user.click(start);
    expect(store.getState().handbookLab.runs[1]!.safety).toBe(true);
    expect(store.getState().handbookLab.runs[1]!.step).toBe(0);
  });

  it('lets a student watch without the precautions, and never writes the demonstration to their work', async () => {
    const store = makeStore();
    store.getState().openHandbookLab(1);
    const { user } = renderApp(store);
    await user.click(
      await screen.findByRole('radio', { name: new RegExp(`^${tx('practical.mode.automatic')}`) }),
    );
    await user.click(screen.getByRole('button', { name: tx('practical.start') }));
    const next = screen.getByRole('button', { name: tx('practical.next') });
    for (let i = 0; i < handbookPractice.models.get(1)!.steps.length; i++) await user.click(next);
    expect(screen.getByRole('button', { name: tx('practical.try_yourself') })).toBeVisible();
    expect(store.getState().handbookLab.runs[1]!.step).toBe(0);
    await user.click(screen.getByRole('button', { name: tx('practical.try_yourself') }));
    expect(screen.getByRole('checkbox')).not.toBeChecked();
  });

  it('on my own: hides the steps, refuses a wrong order, and offers a hint', async () => {
    const store = makeStore();
    store.getState().openTeaching(teachingPractice.bundled[0]!);
    const { user } = renderApp(store);
    const d = teachingPractice.bundled[0]!;
    await startPractical(user, 'manual');
    const steps = await openTab(user, 'steps');
    expect(steps.getByText(new RegExp(String(d.tests[0]!.steps.length)))).toBeVisible();
    expect(steps.queryByText(d.tests[0]!.steps[0]!.title.en)).toBeNull();
    const last = d.tests[0]!.steps.at(-1)!;
    const tool = (id: string) => d.apparatus.find((a) => a.id === id)!.label.en;
    const tray = within(screen.getByText(tx('practical.instruments')).closest('details')!);
    await user.click(tray.getByRole('button', { name: tool(last.apparatusId) }));
    await user.click(screen.getByRole('button', { name: last.title.en }));
    expect(screen.getByRole('alert')).toHaveTextContent(tx('practical.not_now'));
    const key = `${d.id}@${d.revision}`;
    expect(store.getState().teaching.runs[key]!.step).toBe(0);
    expect(store.getState().practiceJourneys[key]!.mistakes).toBe(1);
    const first = d.tests[0]!.steps[0]!;
    await user.click(screen.getByRole('button', { name: tx('ui.practice.hint') }));
    expect(
      screen.getByText(tx('practical.hint_text', { step: first.title.en, instrument: tool(first.apparatusId) })),
    ).toBeVisible();
    await user.click(tray.getByRole('button', { name: tool(first.apparatusId) }));
    await user.click(screen.getByRole('button', { name: first.title.en }));
    expect(store.getState().teaching.runs[key]!.step).toBe(1);
  });

  it('works by tapping the instrument itself on the bench', async () => {
    const d = teachingPractice.bundled[0]!;
    const store = makeStore();
    store.getState().openTeaching(d);
    const { user } = renderApp(store);
    await startPractical(user);
    const bench = within(screen.getByRole('group', { name: tx('practical.bench') }));
    const first = d.tests[0]!.steps[0]!;
    const named = (id: string) =>
      bench.getByRole('button', { name: d.apparatus.find((a) => a.id === id)!.label.en });
    const other = d.apparatus.find((a) => a.id !== first.apparatusId)!;
    await user.click(named(other.id));
    expect(screen.getByRole('alert')).toBeVisible();
    await user.click(named(first.apparatusId));
    expect(store.getState().teaching.runs[`${d.id}@${d.revision}`]!.step).toBe(1);
  });

  it('keeps answers across languages, tabs and library visits, separately for each practical', async () => {
    const store = makeStore();
    store.getState().openHandbookLab(1);
    const { user } = renderApp(store);
    await startPractical(user);
    const exact = 'My own answer.\nසිංහල';
    fireEvent.change((await openTab(user, 'questions')).getAllByRole('textbox')[0]!, {
      target: { value: exact },
    });
    act(() => store.getState().setLocale('si'));
    expect(screen.getAllByRole('textbox')[0]).toHaveValue(exact);
    act(() => store.getState().setLocale('en'));
    act(() => store.getState().openHandbookLab(2));
    await startPractical(user);
    expect((await openTab(user, 'questions')).getAllByRole('textbox')[0]).toHaveValue('');
    act(() => store.getState().openHandbookLab(1));
    expect((await screen.findAllByRole('textbox'))[0]).toHaveValue(exact);
    await openTab(user, 'steps');
    await finishTrial(user);
    await user.click(screen.getByRole('button', { name: tx('practical.finish') }));
    expect(screen.getByText(/My own answer\./)).toBeVisible();
  });
});

describe('saved practice', () => {
  const key = PRACTICE_KEY;
  it('comes back after a refresh, in the same place, for the same student only', async () => {
    const storage = window.sessionStorage;
    storage.clear();
    const store = makeStore();
    const stop = keepPractice(store, storage, 'student-a');
    store.getState().openHandbookLab(5);
    const act1 = store.getState().actHandbookLab;
    act1({ type: 'safety', checked: true } as never);
    const step = handbookPractice.models.get(5)!.steps[0]!;
    act1({ type: 'step', id: step } as never);
    const before = store.getState().handbookLab.runs[5]!;
    stop();
    expect(storage.getItem(key)).toBeTruthy();
    const again = makeStore();
    expect(restorePractice(again, storage, 'student-a')).toBe(true);
    expect(again.getState().view).toBe('handbook_lab');
    expect(again.getState().handbookLab.runs[5]!.step).toBe(before.step);
    expect(again.getState().handbookLab.runs[5]!.safety).toBe(before.safety);
    const other = makeStore();
    expect(restorePractice(other, storage, 'student-b')).toBe(false);
    expect(other.getState().handbookLab.runs[5]).toBeUndefined();
    expect(storage.getItem(key)).toBeNull();
  });
  it('ignores a damaged record instead of failing', () => {
    window.sessionStorage.setItem(key, '{"user":"a","handbook":');
    expect(restorePractice(makeStore(), window.sessionStorage, 'a')).toBe(false);
    expect(window.sessionStorage.getItem(key)).toBeNull();
  });
});
