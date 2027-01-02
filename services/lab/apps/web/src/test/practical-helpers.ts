import { screen, within } from '@testing-library/react';
import type userEvent from '@testing-library/user-event';
import { resources } from '../i18n';

type User = ReturnType<typeof userEvent.setup>;
export const tx = (key: string, values: Record<string, string | number> = {}) =>
  Object.entries(values).reduce(
    (text, [name, value]) => text.replaceAll(`{{${name}}}`, String(value)),
    resources.en.translation[key]!,
  );
const button = (key: string) => screen.queryByRole('button', { name: tx(key) });

/** From the start screen to the bench. */
export async function startPractical(user: User, mode: 'guided' | 'manual' = 'guided') {
  await user.click(await screen.findByRole('radio', { name: new RegExp(`^${tx(`practical.mode.${mode}`)}`) }));
  await user.click(screen.getByRole('checkbox'));
  await user.click(screen.getByRole('button', { name: tx('practical.start') }));
}
/** Carries out every guided step, reading the instruments where the step asks for values. */
export async function finishTrial(user: User) {
  while (!screen.queryByRole('heading', { name: tx('practical.trial_done') })) {
    const read = button('practical.read_instrument');
    if (read) await user.click(read);
    const answer = button('practical.use_answer');
    if (answer) await user.click(answer);
    await user.click(screen.getByRole('button', { name: tx('practical.do_step') }));
  }
}
export const openTab = async (user: User, tab: string) => {
  await user.click(screen.getByRole('tab', { name: tx(`practical.tab.${tab}`) }));
  return within(screen.getByRole('tabpanel'));
};
