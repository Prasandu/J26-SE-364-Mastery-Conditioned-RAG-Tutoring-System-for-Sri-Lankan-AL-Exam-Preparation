import { expect, test } from '@playwright/test';
import { en, si, noHorizontalOverflow, openDetailed } from './helpers';

test('the library lists all 45 practicals in both languages, with search and unit filter', async ({
  page,
}, info) => {
  test.setTimeout(120_000);
  await page.goto('/');
  await page.getByRole('button', { name: en('ui.nav.library'), exact: true }).click();
  const cards = page.locator('.practical-card');
  for (const locale of ['en', 'si'] as const) {
    const text = locale === 'en' ? en : si;
    await page.locator(`.language-switcher button[lang="${locale}"]`).click();
    await expect(cards).toHaveCount(45);
    await expect(cards.locator('.practical-card__number')).toHaveText(
      Array.from({ length: 45 }, (_, i) => String(i + 1)),
    );
    await noHorizontalOverflow(page);
    await page.screenshot({
      path: `final-screens/handbook/${info.project.name}-${locale}-library.png`,
    });
    await page.getByLabel(text('ui.library.unit_filter')).selectOption('6');
    await expect(cards).toHaveCount(15);
    const search = page.getByLabel(text('ui.library.search_label'));
    await search.fill('KMnO₄');
    await expect(cards).toHaveCount(1);
    await search.fill('no-such-practical');
    await expect(page.getByText(text('ui.library.no_match_title'))).toBeVisible();
    await page.getByRole('button', { name: text('ui.library.clear_filters') }).click();
    await expect(cards).toHaveCount(45);
  }
  await page.locator('.language-switcher button[lang="en"]').click();
  await openDetailed(page);
  await expect(page.getByRole('heading', { level: 1, name: en('exp04.title') })).toBeVisible();
});
