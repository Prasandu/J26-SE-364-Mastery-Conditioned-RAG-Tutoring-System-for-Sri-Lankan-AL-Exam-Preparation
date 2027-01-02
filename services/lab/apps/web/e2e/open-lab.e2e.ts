import { expect, test } from '@playwright/test';

test('the open laboratory works out its result from what is added', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /librar/i }).first().click();
  await page.getByRole('button', { name: 'Open the laboratory' }).click();
  await page.getByRole('button', { name: /^2D/ }).click();

  const result = page.getByRole('region', { name: 'Result' });
  const add = page.getByRole('button', { name: 'Add to the vessel' });
  const pour = async (name: string, amount: string) => {
    await page.getByRole('searchbox').fill(name);
    await page.locator('.open-bench__list button').first().click();
    await page.getByRole('spinbutton').fill(amount);
    await add.click();
    await expect(add).toBeEnabled({ timeout: 15_000 });
  };
  await pour('Aluminium chloride', '2');
  await pour('Sodium hydroxide', '0.5');
  await expect(result).toContainText('precipitate of Al(OH)₃');
  await pour('Sodium hydroxide', '5');
  await expect(result).toContainText('dissolves');

  // The work is still there after coming back.
  await page.reload();
  await expect(page.getByText('5 cm³ Sodium hydroxide (1 mol dm⁻³)', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'සිංහල' }).click();
  await expect(page.getByRole('heading', { name: 'විවෘත රසායනාගාරය' })).toBeVisible();
});

test('a practical offers its own chemicals for free exploring', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /librar/i }).first().click();
  await page.getByRole('button', { name: 'Open practical 21', exact: true }).click();
  const explore = page.getByRole('button', { name: 'Explore freely' }).first();
  await expect(explore).toBeDisabled(); // the precautions come first
  await page.locator('.practical-start__safety input').check();
  await explore.click();
  await expect(page.locator('.open-bench__list button', { hasText: 'Cobalt(II) chloride' })).toBeVisible();
  await expect(page.locator('.open-bench__list button', { hasText: 'Ethanal' })).toHaveCount(0);
  await page.getByLabel('Show every chemical').check();
  await expect(page.locator('.open-bench__list button', { hasText: 'Ethanal' })).toHaveCount(1);
});
