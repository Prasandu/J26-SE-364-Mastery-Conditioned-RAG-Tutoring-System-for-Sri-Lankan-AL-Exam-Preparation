import { finishTrial, openTab, startPractical, tx } from './practical-helpers';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nextProvider } from 'react-i18next';
import type { TeachingDefinition, TeachingRecord } from '@vlab/contracts';
import { teachingPractice } from '../engine/localAdapter';
import { createI18n } from '../i18n';
import { makeStore, renderApp } from './helpers';
import { StoreProvider } from '../store/StoreProvider';
import { SimulationAuthor } from '../admin/SimulationAuthor';
import type { AdminClient } from '../admin/adminClient';

afterEach(cleanup);

describe('teaching workspaces', () => {
  it.each(teachingPractice.bundled)('$id can be completed on the guided bench', async (d) => {
    const store = makeStore();
    const original = store.getState().engine;
    store.getState().openTeaching(d);
    const { user } = renderApp(store);
    await screen.findByRole('heading', { level: 1, name: d.title.en });
    await startPractical(user);
    await finishTrial(user);
    const run = store.getState().teaching.runs[`${d.id}@${d.revision}`]!;
    expect(run.trials).toHaveLength(1);
    act(() => store.getState().setLocale('si'));
    expect(screen.getByRole('heading', { level: 1, name: d.title.si })).toBeVisible();
    expect(store.getState().engine).toBe(original);
  });

  it('refuses a bath that is too warm, then records exact notes in the report', async () => {
    const d = teachingPractice.bundled.find((d) => d.experimentNumber === 29)!;
    const store = makeStore();
    store.getState().openTeaching(d);
    const { user } = renderApp(store);
    await startPractical(user);
    while (!screen.queryByRole('spinbutton'))
      await user.click(screen.getByRole('button', { name: tx('practical.do_step') }));
    const key = `${d.id}@${d.revision}`;
    const before = store.getState().teaching.runs[key]!.step;
    const bath = screen.getByRole('spinbutton');
    await user.clear(bath);
    await user.type(bath, '12');
    await user.click(screen.getByRole('button', { name: tx('practical.do_step') }));
    expect(screen.getByRole('alert')).toHaveTextContent(tx('teaching.error.temperature'));
    expect(store.getState().teaching.runs[key]!.step).toBe(before);
    await finishTrial(user);
    await user.type(
      (await openTab(user, 'notes')).getByLabelText(tx('labs.notes')),
      'Exact text. සිංහල',
    );
    await openTab(user, 'steps');
    await user.click(screen.getByRole('button', { name: tx('practical.finish') }));
    expect(screen.getByText(d.outcomes[0]!.observation.en)).toBeVisible();
    expect(screen.getByText('Exact text. සිංහල')).toBeVisible();
  });

  it('starts kinetics times blank and calculates only from the recorded times', async () => {
    const d = teachingPractice.bundled.find((d) => d.experimentNumber === 30)!;
    const store = makeStore();
    store.getState().openTeaching(d);
    const { user } = renderApp(store);
    await startPractical(user);
    while (!screen.queryAllByRole('spinbutton').length)
      await user.click(screen.getByRole('button', { name: tx('practical.do_step') }));
    const inputs = screen.getAllByRole('spinbutton');
    expect(inputs).toHaveLength(5);
    for (const input of inputs) expect(input).toHaveValue(null);
    expect(screen.getByRole('button', { name: tx('practical.do_step') })).toBeDisabled();
    for (const [i, c] of d.concentrationsMolDm3.entries())
      await user.type(inputs[i]!, String(100 / c));
    await user.tab();
    while (!screen.queryByRole('heading', { name: tx('practical.trial_done') }))
      await user.click(screen.getByRole('button', { name: tx('practical.do_step') }));
    expect(screen.getByRole('table')).toBeVisible();
    expect(screen.getByText(/Estimated concentration order/).parentElement).toHaveTextContent(
      /1(\.0+)?\b/,
    );
  });
});

describe('no-code authoring form', () => {
  it('saves staged, separately activates, and removes availability when edited', async () => {
    const records: TeachingRecord[] = [];
    const client = {
      simulationModels: vi.fn(async () => records),
      saveSimulationModel: vi.fn(
        async (id: string | null, version: number | null, definition: TeachingDefinition) => {
          const record: TeachingRecord = {
            id: id ?? 'a'.repeat(32),
            version: (version ?? 0) + 1,
            createdAt: '2026-10-21T12:00:00Z',
            updatedAt: '2026-10-21T12:00:00Z',
            definition,
            status: 'staged',
            review: null,
          };
          records[0] = record;
          return record;
        },
      ),
      activateLocalSimulation: vi.fn(async (id: string, version: number, reviewer: string) => {
        const record: TeachingRecord = {
          ...records[0]!,
          id,
          version: version + 1,
          status: 'local_active',
          review: { reviewer, date: '2026-10-21T12:00:00Z' },
        };
        records[0] = record;
        return record;
      }),
    } as unknown as AdminClient;
    const store = makeStore(),
      user = userEvent.setup();
    render(
      <I18nextProvider i18n={createI18n()}>
        <StoreProvider store={store}>
          <SimulationAuthor client={client} />
        </StoreProvider>
      </I18nextProvider>,
    );
    await user.click(screen.getByRole('button', { name: tx('teaching.author.save') }));
    await waitFor(() => expect(client.saveSimulationModel).toHaveBeenCalledTimes(1));
    expect(store.getState().teaching.authored).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: tx('teaching.author.review') }));
    await user.type(screen.getByLabelText(tx('teaching.author.reviewer')), 'Local reviewer');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: tx('teaching.author.activate') }));
    await waitFor(() => expect(store.getState().teaching.authored).toHaveLength(1));
    await user.click(screen.getByRole('button', { name: tx('teaching.author.guide') }));
    const group = screen.getByRole('group', { name: tx('teaching.author.title_field') });
    const title = within(group).getByLabelText(tx('teaching.author.en'));
    await user.clear(title);
    await user.type(title, 'My reviewed local practical');
    await user.click(screen.getByRole('button', { name: tx('teaching.author.save') }));
    await waitFor(() => expect(client.saveSimulationModel).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(store.getState().teaching.authored).toHaveLength(0));
    expect(records[0]!.definition.revision).toBe(2);
  });
});
