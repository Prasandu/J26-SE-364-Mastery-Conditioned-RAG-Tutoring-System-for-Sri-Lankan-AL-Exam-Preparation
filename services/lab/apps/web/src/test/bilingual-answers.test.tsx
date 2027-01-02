import { act, fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeStore, renderApp } from './helpers';
import { resources } from '../i18n';
import { finishTrial, openTab, startPractical, tx } from './practical-helpers';

const en = resources.en.translation;
const si = resources.si.translation;

describe('optional preparation and bilingual answer feedback', () => {
  it('starts with unanswered questions, keeps partial text and still requires the precautions', async () => {
    const store = makeStore();
    store.getState().openHandbookLab(1);
    const { user } = renderApp(store);
    await user.click(await screen.findByText(tx('practical.before_you_start')));
    fireEvent.change(screen.getAllByRole('textbox')[0]!, { target: { value: 'මගේ අදහස' } });
    expect(screen.getByRole('button', { name: tx('practical.start') })).toBeDisabled();
    await startPractical(user);
    expect(store.getState().handbookLab.runs[1]!.step).toBe(0);
    const questions = await openTab(user, 'questions');
    expect(questions.getAllByRole('textbox')[0]).toHaveValue('මගේ අදහස');
  });

  it('offers the same explicit skip for Experiment 4 without bypassing guided safety', async () => {
    const store = makeStore();
    store.getState().navigate('prelab');
    const { user } = renderApp(store);
    await user.click(screen.getByRole('button', { name: en['ui.journey.skip_prelab']! }));
    expect(store.getState().view).toBe('mode');
    expect(store.getState().canStart()).toBe(false);
  });

  it('shows unanswered questions as unanswered in the report', async () => {
    const store = makeStore();
    store.getState().openHandbookLab(1);
    const { user } = renderApp(store);
    await startPractical(user);
    await finishTrial(user);
    await user.click(screen.getByRole('button', { name: tx('practical.finish') }));
    expect(screen.getAllByText(en['ui.journey.not_answered']!).length).toBeGreaterThan(2);
  });

  it('checks Sinhala under an English UI, invalidates stale feedback, and never grades an unsupported question', async () => {
    const store = makeStore();
    store.getState().navigate('prelab');
    const { user } = renderApp(store);
    const answer = screen.getByLabelText(`2. ${en['exp04.prelab.q2.prompt']!}`);
    const field = answer.closest('.field')! as HTMLElement;
    fireEvent.change(answer, {
      target: { value: 'ද්‍රාව්‍යයේ මවුල ප්‍රමාණය ද්‍රාවණයේ පරිමාවෙන් බෙදන්න.' },
    });
    await user.click(within(field).getByRole('button', { name: en['ui.answers.check']! }));
    expect(within(field).getByRole('status')).toHaveAttribute('lang', 'si');
    expect(within(field).getByText(si['ui.answers.matches_guide']!)).toBeVisible();
    fireEvent.change(answer, { target: { value: 'c = V/n' } });
    expect(within(field).queryByRole('status')).toBeNull();
    act(() => store.getState().setLocale('si'));
    await user.click(within(field).getByRole('button', { name: si['ui.answers.check']! }));
    expect(within(field).getByText(en['ui.answers.needs_revision']!)).toBeVisible();
    const unknown = screen.getByLabelText(`1. ${si['exp04.prelab.q1.prompt']!}`);
    fireEvent.change(unknown, { target: { value: 'මගේ පිළිතුර.' } });
    await user.click(
      within(unknown.closest('.field')! as HTMLElement).getByRole('button', {
        name: si['ui.answers.check']!,
      }),
    );
    expect(screen.getByText(si['ui.answers.review_required']!)).toBeVisible();
  });
});
