import { fireEvent, render, screen, within } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { describe, expect, it, vi } from 'vitest';
import en from '../../../../content/locales/en/open.json';
import presets from '../../../../content/library/open-bench.v1.json';
import { openBench, type VesselAction } from '../engine/localAdapter';
import { createI18n } from '../i18n';
import { OpenBench } from '../practical/OpenBench';
import { openDuration, openFrame, standing, type Move } from '../practical/openScene';
import { EMPTY_PRESET, presetFor } from '../practical/openPresets';
import type { ExploreState } from '../store/practiceJourney';

const words = en as Record<string, unknown>;
const bench = (onSave = vi.fn(), saved: ExploreState | null = null) => {
  const { unmount } = render(
    <I18nextProvider i18n={createI18n('en')}>
      <OpenBench preset={EMPTY_PRESET} saved={saved} onSave={onSave} />
    </I18nextProvider>,
  );
  return { save: onSave, unmount };
};
const add = (name: string, amount: string, strength?: string) => {
  const shelf = document.querySelector<HTMLElement>('.open-bench__list')!;
  const button = within(shelf).getAllByRole('button').find((b) => b.firstChild?.textContent === name)!;
  fireEvent.click(button);
  if (strength) fireEvent.change(screen.getByLabelText('Concentration'), { target: { value: strength } });
  fireEvent.change(screen.getByRole('spinbutton'), { target: { value: amount } });
  fireEvent.click(screen.getByRole('button', { name: 'Add to the vessel' }));
};
const result = () => screen.getByRole('region', { name: 'Result' }).textContent!;

describe('the open bench', () => {
  it('has a name for every chemical, danger and solid', () => {
    for (const r of openBench.shelf) {
      expect(words[`open.reagent.${r.id}`], r.id).toBeTruthy();
      for (const d of r.danger ?? []) expect(words[`open.danger.${d}`], d).toBeTruthy();
    }
  });
  it('offers only chemicals that are on the shelf', () => {
    for (const [number, p] of Object.entries(presets.practicals)) for (const id of p.reagents) expect(openBench.reagent(id), `${number} ${id}`).toBeTruthy();
    expect(presetFor(1)).toBeNull();
    expect(presetFor(21)).not.toBeNull();
  });
  it('gives a different result when the amount is different', () => {
    bench();
    add('Copper(II) sulfate', '2');
    add('Aqueous ammonia', '0.1');
    expect(result()).toMatch(/precipitate of Cu\(OH\)₂/);
    add('Aqueous ammonia', '10');
    expect(result()).toMatch(/dissolves/);
    expect(result()).toMatch(/deep blue|blue/);
  });
  it('refuses what is unsafe and leaves the vessel alone', () => {
    const { save } = bench();
    add('Hydrochloric acid', '2');
    add('Sodium (rice-grain piece)', '0.05');
    expect(screen.getByRole('alert')).toHaveTextContent(/explode/);
    expect(save).toHaveBeenCalledTimes(1);
  });
  it('undoes, empties and brings saved work back by replaying it', () => {
    const { save, unmount } = bench();
    add('Silver nitrate', '2');
    add('Sodium chloride', '2');
    const before = result();
    const saved = save.mock.lastCall![0] as ExploreState;
    fireEvent.click(screen.getByRole('button', { name: 'Undo last' }));
    expect(result()).not.toBe(before);
    fireEvent.click(screen.getByRole('button', { name: 'Empty and rinse' }));
    expect(result()).toMatch(/vessel is empty/);
    unmount();
    bench(vi.fn(), saved);
    expect(result()).toBe(before);
  });
  it('compares vessels side by side', () => {
    bench();
    add('Hydrochloric acid', '2');
    fireEvent.click(screen.getByRole('button', { name: /New vessel/ }));
    expect(result()).toMatch(/vessel is empty/);
    fireEvent.click(screen.getByRole('button', { name: 'Boiling tube 1' , pressed: false }));
    expect(result()).not.toMatch(/vessel is empty/);
  });
  it('draws a whole action without a jump or an impossible number', () => {
    const script: VesselAction[] = [
      { type: 'add', reagent: 'copper_sulfate', amount: 5, strength: openBench.reagent('copper_sulfate')!.usual! },
      { type: 'add', reagent: 'metal_zn', amount: 0.5 },
      { type: 'heat', to: 'boil' },
      { type: 'bubble', gas: 'CO2' },
      { type: 'test', test: 'blue_litmus' },
      { type: 'filter' },
    ];
    let was = { state: openBench.empty('beaker'), look: openBench.look(openBench.empty('beaker')) };
    for (const action of script) {
      const now = openBench.act(was.state, action);
      expect(now.error, JSON.stringify(action)).toBeNull();
      const move: Move = { action, colour: '#abcdef', form: 'liquid', looks: now.looks, from: was.look };
      const view = (look: typeof was.look) => standing([{ kind: 'beaker', look, label: 'v' }], 0, move, 't');
      expect(openDuration(move)).toBeGreaterThan(0);
      for (let i = 0; i <= 50; i++) {
        const { scene } = openFrame(view(was.look), view(now.looks.at(-1)!), move, i / 50);
        for (const it of scene.items) {
          expect([it.x, it.y, it.z, it.tilt, it.contents.level].every(Number.isFinite), `${action.type} ${i}`).toBe(true);
          expect(it.contents.level).toBeLessThanOrEqual(1);
        }
      }
      was = { state: now.state, look: now.looks.at(-1)! };
    }
  });
});
