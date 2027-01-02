import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import handbook from '../../../../content/library/handbook-first20.v1.json';
import { resources } from '../i18n';
import { makeLocalAdapter, makeStore, renderApp } from './helpers';

const en = resources.en.translation;
const si = resources.si.translation;

describe('first 20 handbook practicals', () => {
  it('retains source identity, complete numbering, page ranges and bilingual keys', () => {
    expect(handbook.documentSha256).toBe(
      '1d32553317439d992adccc75ba905f98e35b87536607362736f175722ab9fcbe',
    );
    expect(handbook.entries.map((e) => e.experimentNumber)).toEqual(
      Array.from({ length: 20 }, (_, i) => i + 1),
    );
    for (const entry of handbook.entries) {
      expect(entry.pdfPage).toBe(entry.printedPage + 8);
      expect(entry.pdfPageEnd).toBe(entry.printedPageEnd + 8);
      expect(entry.pdfPageEnd).toBeGreaterThanOrEqual(entry.pdfPage);
      for (const key of [entry.titleKey, entry.unitTitleKey, entry.aimKey]) {
        expect(en[key], key).toBeTruthy();
        expect(si[key], key).toBeTruthy();
      }
    }
  });

  it('shows all 45 practicals in order, each ready to open in three modes', async () => {
    const store = makeStore();
    store.getState().navigate('library');
    renderApp(store);
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(45));
    const cards = screen.getAllByRole('article');
    for (const [i, entry] of handbook.entries.entries())
      expect(
        within(cards[i]!).getByRole('heading', { name: en[entry.titleKey]! }),
      ).toBeInTheDocument();
    for (const [i, card] of cards.entries()) {
      expect(within(card).getByText(String(i + 1))).toBeInTheDocument();
      expect(within(card).getByRole('button')).toBeEnabled();
      for (const mode of ['automatic', 'guided', 'manual'])
        expect(within(card).getByText(en[`practical.mode.${mode}`]!)).toBeInTheDocument();
    }
  });

  it('opens a practical from its card', async () => {
    const store = makeStore();
    store.getState().navigate('library');
    const { user } = renderApp(store);
    await user.click(await screen.findByRole('button', { name: 'Open practical 45' }));
    expect(store.getState().view).toBe('teaching_lab');
    expect(await screen.findByText(en['practical.choose_mode']!)).toBeVisible();
  });

  it('filters by unit and searches titles', async () => {
    const store = makeStore();
    store.getState().navigate('library');
    const { user } = renderApp(store);
    await screen.findByRole('button', { name: 'Open practical 4' });
    await user.selectOptions(screen.getByLabelText(en['ui.library.unit_filter']!), '6');
    expect(screen.getAllByRole('article')).toHaveLength(15);
    await user.type(screen.getByLabelText(en['ui.library.search_label']!), 'KMnO₄');
    expect(screen.getAllByRole('article')).toHaveLength(1);
    expect(
      screen.getByRole('heading', { name: en['ui.handbook.exp20.title']! }),
    ).toBeInTheDocument();
  });

  it('keeps aim, source page and draft status with the practical in Sinhala', async () => {
    const store = makeStore();
    store.getState().setLocale('si');
    store.getState().openHandbookLab(20);
    renderApp(store);
    expect(await screen.findByText(si['ui.handbook.exp20.aim']!)).toBeVisible();
    expect(screen.getByText(si['ui.handbook.translation_draft']!)).toBeVisible();
    expect(screen.getByText(/75–76/)).toHaveTextContent('67–68');
  });

  it('opens practical 4 like every other one, and keeps its detailed version one link away', async () => {
    const store = makeStore(42, { ...makeLocalAdapter(), listExperiments: async () => [] });
    store.getState().navigate('library');
    const { user } = renderApp(store);
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(45));
    expect(screen.queryByRole('button', { name: en['ui.card.start']! })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Open practical 4' }));
    expect(store.getState().view).toBe('handbook_lab');
    expect(await screen.findByText(en['practical.choose_mode']!)).toBeVisible();
    await user.click(screen.getByRole('button', { name: en['practical.detailed']! }));
    expect(store.getState().view).toBe('overview');
  });
});
