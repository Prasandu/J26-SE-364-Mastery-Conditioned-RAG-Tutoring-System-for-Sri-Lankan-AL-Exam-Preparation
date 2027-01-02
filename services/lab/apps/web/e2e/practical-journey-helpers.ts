import { expect, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { en } from './helpers';

const locales = join(dirname(fileURLToPath(import.meta.url)), '../../../content/locales/en');
const words = JSON.parse(readFileSync(join(locales, 'practical.json'), 'utf8')) as Record<
  string,
  string
>;
/** English text of a `practical.*` key. */
export const px = (key: string, values: Record<string, string | number> = {}) =>
  Object.entries(values).reduce(
    (text, [name, value]) => text.replaceAll(`{{${name}}}`, String(value)),
    words[`practical.${key}`]!,
  );

export async function openPractical(page: Page, number: number) {
  await page.goto('/');
  await page.getByRole('button', { name: en('ui.nav.library'), exact: true }).click();
  await page.getByRole('button', { name: px('open_named', { number }), exact: true }).click();
  await expect(page.locator('.practical--start')).toBeVisible({ timeout: 30_000 });
}

/** From the start screen to the bench. Doing the practical needs the precautions ticked. */
export async function startPractical(
  scope: Page | Locator,
  mode: 'automatic' | 'guided' | 'manual' = 'guided',
) {
  await scope.locator(`input[name="practical-mode"][value="${mode}"]`).check({ force: true });
  const start = scope.getByRole('button', { name: px('start'), exact: true });
  if (mode !== 'automatic') {
    await expect(start).toBeDisabled();
    await scope.locator('.practical-start__safety').getByRole('checkbox').check();
  }
  await start.click();
  await expect(scope.locator('.practical-bench-layout')).toBeVisible();
}

/** Carries out every guided step; returns how many there were. */
export async function finishTrial(scope: Page | Locator) {
  const bar = scope.locator('.practical-progress progress');
  const total = Number(await bar.getAttribute('max'));
  for (let step = Number(await bar.getAttribute('value')); step < total; step++) {
    const read = scope.getByRole('button', { name: px('read_instrument'), exact: true });
    if (await read.isVisible()) await read.click();
    const help = scope.locator('.practical-help summary');
    if (await help.isVisible()) {
      await help.click();
      await scope.getByRole('button', { name: px('use_answer'), exact: true }).click();
    }
    await scope.getByRole('button', { name: px('do_step'), exact: true }).click();
    await expect(bar).toHaveAttribute('value', String(step + 1));
  }
  await expect(scope.getByRole('heading', { name: px('trial_done'), exact: true })).toBeVisible();
  return total;
}

/** Repeats the practical until the report is offered, then opens it. */
export async function finishPractical(scope: Page | Locator) {
  const finish = scope.getByRole('button', { name: px('finish'), exact: true });
  await finishTrial(scope);
  for (let trial = 1; trial < 6 && (await finish.isDisabled()); trial++) {
    await scope.getByRole('button', { name: px('another_trial'), exact: true }).click();
    await finishTrial(scope);
  }
  await finish.click();
  await expect(scope.getByRole('heading', { name: px('report'), exact: true })).toBeVisible();
}
