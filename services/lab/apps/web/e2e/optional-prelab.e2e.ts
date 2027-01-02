import { expect, test } from '@playwright/test';
import { en, si, noHorizontalOverflow, openDetailed } from './helpers';
import { openPractical, px, startPractical } from './practical-journey-helpers';

for (const number of [1, 21]) {
  test(`practical ${number}: preparation is optional, writing is kept and precautions are required`, async ({
    page,
  }) => {
    await openPractical(page, number);
    await page.getByText(px('before_you_start'), { exact: true }).click();
    await page.getByRole('textbox').first().fill('මගේ මූලික අදහස.');
    await startPractical(page);
    await expect(page.locator('.practical-progress progress')).toHaveAttribute('value', '0');
    await page.getByRole('tab', { name: px('tab.questions') }).click();
    await expect(page.getByRole('tabpanel').getByRole('textbox').first()).toHaveValue(
      'මගේ මූලික අදහස.',
    );
    await noHorizontalOverflow(page);
  });
}

test('Experiment 4: source checks follow the written answer language and allow explicit skip', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: en('ui.nav.library'), exact: true }).click();
  await openDetailed(page);
  await page.getByRole('button', { name: en('ui.nav.to_prelab'), exact: true }).click();
  const answer = page.locator('#prelab-q2');
  const field = page.locator('.field').filter({ has: answer });
  await answer.fill('ද්‍රාව්‍යයේ මවුල ප්‍රමාණය ද්‍රාවණයේ පරිමාවෙන් බෙදන්න.');
  await field.getByRole('button', { name: en('ui.answers.check'), exact: true }).click();
  await expect(field.getByRole('status')).toHaveAttribute('lang', 'si');
  await expect(field.getByText(si('ui.answers.matches_guide'), { exact: true })).toBeVisible();
  await answer.fill('c = V/n');
  await expect(field.getByRole('status')).toHaveCount(0);
  await field.getByRole('button', { name: en('ui.answers.check'), exact: true }).click();
  await expect(field.getByText(en('ui.answers.needs_revision'), { exact: true })).toBeVisible();
  await page.getByRole('button', { name: en('ui.journey.skip_prelab'), exact: true }).click();
  await expect(page.getByRole('button', { name: en('ui.mode.start'), exact: true })).toBeDisabled();
  await noHorizontalOverflow(page);
});
