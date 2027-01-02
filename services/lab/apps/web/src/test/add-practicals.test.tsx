import type { PracticalDocument, PracticalPreview, TeachingRecord } from '@vlab/contracts';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import { describe, expect, it, vi } from 'vitest';
import { AddPracticals } from '../admin/AddPracticals';
import type { AdminClient } from '../admin/adminClient';
import { PRACTICALS_CHANGED } from '../admin/LocalTeachingSync';
import { teachingPractice } from '../engine/localAdapter';
import { createI18n } from '../i18n';
import { StoreProvider } from '../store/StoreProvider';
import { makeStore, renderApp } from './helpers';
import { tx } from './practical-helpers';

const definition = {
  ...teachingPractice.bundled[0]!,
  id: 'pdf-abc-0',
  experimentNumber: 46,
  title: { en: 'Testing for copper ions', si: 'කොපර් අයන පරීක්ෂාව' },
};
const document: PracticalDocument = {
  id: 'a'.repeat(32),
  name: 'guide.pdf',
  pageCount: 2,
  practicals: [{ index: 0, title: 'Testing for copper ions', pages: [1, 2], libraryNumber: null }],
  readers: ['gemini', 'groq'],
};
const preview: PracticalPreview = {
  documentId: document.id,
  index: 0,
  definition,
  questions: [],
  evidence: [{ about: 'Add ammonia.', quote: 'Add ammonia', page: 2, basis: 'document' }],
  readers: ['gemini'],
  sinhala: 'translated',
  checks: [
    { code: 'instruments', status: 'ok', detail: 'Test tube, Dropper' },
    { code: 'instrument_corrected', status: 'fixed', detail: 'Switch: Electrodes → Switch' },
  ],
  sameAs: null,
};
const record = { definition } as unknown as TeachingRecord;

function open(over: Partial<AdminClient> = {}) {
  const client = {
    practicalDocuments: vi.fn(async () => []),
    uploadPracticals: vi.fn(async () => document),
    readPractical: vi.fn(async () => preview),
    addPractical: vi.fn(async () => record),
    addKnowledgeDocument: vi.fn(async () => ({ status: 'active', newChunks: 12 })),
    ...over,
  } as unknown as Required<AdminClient>;
  const store = makeStore();
  render(
    <I18nextProvider i18n={createI18n()}>
      <StoreProvider store={store}>
        <AddPracticals client={client} maxBytes={25 * 1024 * 1024} onOpenKnowledge={vi.fn()} />
      </StoreProvider>
    </I18nextProvider>,
  );
  return { client, store, user: userEvent.setup() };
}
const choose = (user: ReturnType<typeof userEvent.setup>) =>
  user.upload(
    screen.getByLabelText(new RegExp(tx('admin.import.drop'))),
    new File(['%PDF-1.4'], 'guide.pdf', { type: 'application/pdf' }),
  );
const previewButton = () =>
  screen.findByRole('button', { name: new RegExp(`^${tx('admin.add.preview_button')}:`) });

describe('adding a practical from a PDF', () => {
  it('goes from the file to the library without any form when everything is clear', async () => {
    const changed = vi.fn();
    window.addEventListener(PRACTICALS_CHANGED, changed);
    const { client, user } = open();
    await choose(user);
    await user.click(await previewButton());
    expect(await screen.findByRole('heading', { level: 1, name: 'Testing for copper ions' })).toBeVisible();
    expect(screen.getByText(tx('practical.choose_mode'))).toBeVisible();
    await user.click(screen.getByText(tx('admin.add.evidence')));
    expect(screen.getByText(tx('admin.add.basis.document', { page: 2 }))).toBeVisible();
    await user.click(screen.getByRole('button', { name: tx('admin.add.add') }));
    expect(
      await screen.findByText(tx('admin.add.added', { number: 46, title: 'Testing for copper ions' })),
    ).toBeVisible();
    expect(client.readPractical).toHaveBeenCalledWith(document.id, 0, null);
    expect(screen.getByText(tx('admin.add.in_library', { number: 46 }))).toBeVisible();
    expect(changed).toHaveBeenCalledTimes(1);
    window.removeEventListener(PRACTICALS_CHANGED, changed);
  });

  it('asks only the open questions and sends the answers before the preview', async () => {
    const unclear: PracticalPreview = {
      ...preview,
      questions: [
        {
          id: 'o1-1',
          kind: 'observation',
          about: 'Cu(II) · ammonia',
          page: null,
          reason: { code: 'reference_differs', detail: 'Deep blue (RSC)' },
          fields: [
            { name: 'text', value: '', options: null },
            { name: 'colour', value: 'clear', options: ['clear', 'deep_blue'] },
            { name: 'visual', value: 'none', options: ['none', 'precipitate'] },
            { name: 'solid', value: 'white', options: ['white', 'pale_blue'] },
          ],
        },
      ],
    };
    const readPractical = vi.fn(async (_d: string, _i: number, answers: unknown) =>
      answers ? preview : unclear,
    );
    const { user } = open({ readPractical });
    await choose(user);
    await user.click(await previewButton());
    const question = within(await screen.findByRole('group', { name: /Cu\(II\)/ }));
    expect(question.getByText(/Deep blue \(RSC\)/)).toBeVisible();
    const send = screen.getByRole('button', { name: tx('admin.add.see_preview') });
    expect(send).toBeDisabled();
    expect(question.queryByLabelText(tx('admin.add.field.solid'))).toBeNull();
    await user.type(question.getByLabelText(tx('admin.add.field.text')), 'Deep blue solution');
    await user.selectOptions(question.getByLabelText(tx('admin.add.field.colour')), 'deep_blue');
    await user.click(send);
    await screen.findByRole('button', { name: tx('admin.add.add') });
    expect(readPractical).toHaveBeenLastCalledWith(document.id, 0, {
      'o1-1': { text: 'Deep blue solution', colour: 'deep_blue', visual: 'none', solid: 'white' },
    });
  });

  it('reports what was checked, and sends people to the practical the library already has', async () => {
    const known = { ...preview, sameAs: { number: 1, title: 'Cathode rays' } };
    const { user, store } = open({ readPractical: vi.fn(async () => known) });
    await choose(user);
    await user.click(await previewButton());
    await user.click(
      await screen.findByText(tx('admin.add.checks', { passed: 1, fixed: 1, notes: 0 })),
    );
    expect(screen.getByText(/Switch: Electrodes → Switch/)).toBeVisible();
    expect(screen.getByRole('button', { name: tx('admin.add.add_anyway') })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: tx('admin.add.open', { number: 1 }) }));
    expect(store.getState().view).toBe('handbook_lab');
    expect(store.getState().handbookLab.active).toBe(1);
  });

  it('asks for the instrument when the document leaves it open', async () => {
    const unclear: PracticalPreview = {
      ...preview,
      questions: [
        {
          id: 't1-s1',
          kind: 'instrument',
          about: 'Hold the magnet',
          page: 2,
          reason: { code: 'instrument_unknown', detail: 'Magnetron' },
          fields: [
            { name: 'kind', value: '', options: ['magnet', 'metal_plate'] },
            { name: 'keep', value: 'yes', options: ['yes', 'no'] },
          ],
        },
      ],
    };
    const { user } = open({ readPractical: vi.fn(async () => unclear) });
    await choose(user);
    await user.click(await previewButton());
    const send = await screen.findByRole('button', { name: tx('admin.add.see_preview') });
    expect(send).toBeDisabled();
    await user.selectOptions(screen.getByLabelText(tx('admin.add.field.kind')), 'magnet');
    expect(send).toBeEnabled();
  });

  it('teaches the assistant the whole document in one click', async () => {
    const { client, user } = open({ practicalDocuments: vi.fn(async () => [document]) });
    await user.click(await screen.findByRole('button', { name: tx('admin.add.knowledge') }));
    expect(await screen.findByText(tx('admin.add.knowledge_done', { count: 12 }))).toBeVisible();
    expect(client.addKnowledgeDocument).toHaveBeenCalledWith(document.id);
  });

  it('shows added practicals to a student who has no admin access', async () => {
    const store = makeStore();
    store.getState().navigate('library');
    const publishedPracticals = vi.fn(async () => [definition]);
    const noAdmin = {
      publishedPracticals,
      status: () => Promise.reject(new Error('not found')),
    } as unknown as AdminClient;
    renderApp(store, noAdmin);
    await waitFor(() => expect(store.getState().teaching.authored).toHaveLength(1));
    expect(await screen.findByRole('button', { name: 'Open practical 46' })).toBeEnabled();
    expect(screen.getByText(tx('practical.added_from_pdf'))).toBeVisible();
  });
});
