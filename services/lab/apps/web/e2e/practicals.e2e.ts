import { expect, test } from '@playwright/test';
import capabilities from '../../../content/experiments/capabilities.v1.json' with { type: 'json' };
import { en, noHorizontalOverflow } from './helpers';
import { finishPractical, openPractical, px, startPractical } from './practical-journey-helpers';

/** Every practical on the shared bench. */
const NUMBERS = Array.from({ length: 45 }, (_, i) => i + 1);

test('the capability list covers the 45 handbook practicals', () => {
  expect(JSON.stringify(capabilities).match(/"experimentNumber":/g)).toHaveLength(45);
});

for (const number of NUMBERS) {
  test(`practical ${number}: guided from precautions to report, in 2D and 3D`, async ({
    page,
  }, info) => {
    test.setTimeout(240_000);
    const problems: string[] = [];
    page.on('pageerror', (e) => problems.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error' && !/Failed to load resource/.test(m.text()))
        problems.push(m.text());
    });
    await openPractical(page, number);
    await noHorizontalOverflow(page);
    await startPractical(page);
    await expect(page.locator('.practical-stage svg').first()).toBeVisible();
    await page.getByRole('button', { name: '3D laboratory', exact: true }).click();
    await expect(page.locator('.practical-stage canvas[data-ready="true"]')).toBeVisible({
      timeout: 40_000,
    });
    await noHorizontalOverflow(page);
    await page.screenshot({
      path: `final-screens/practicals/${info.project.name}-${number}-3d.png`,
    });
    await page.getByRole('button', { name: '2D laboratory', exact: true }).click();
    await finishPractical(page);
    await expect(page.locator('.practical-report')).not.toContainText(px('no_results'));
    await noHorizontalOverflow(page);
    await page.locator('.language-switcher button[lang="si"]').click();
    await expect(page.locator('.practical')).not.toContainText(
      /\b(?:labs|teaching|practical|ui)\.[a-z_]+/,
    );
    await noHorizontalOverflow(page);
    expect(problems).toEqual([]);
  });
}

for (const number of [1, 4, 13, 21, 30, 36, 45]) {
  test(`practical ${number}: watch to the end, then on my own with a hint`, async ({ page }) => {
    test.setTimeout(240_000);
    await openPractical(page, number);
    await startPractical(page, 'automatic');
    const again = page.getByRole('button', { name: px('try_yourself'), exact: true });
    const next = page.getByRole('button', { name: px('next'), exact: true });
    await page.getByRole('button', { name: px('pause'), exact: true }).click();
    const bar = page.locator('.practical-progress progress');
    const total = Number(await bar.getAttribute('max'));
    for (let i = Number(await bar.getAttribute('value')); i < total; i++) {
      await next.click({ timeout: 20_000 });
      await expect(bar).toHaveAttribute('value', String(i + 1));
    }
    await again.click();
    await startPractical(page, 'manual');
    await expect(bar).toHaveAttribute('value', '0'); // watching never does the student's work
    await page.getByRole('button', { name: en('ui.practice.hint'), exact: true }).click();
    await expect(page.locator('.practical-dock__tool')).toBeVisible();
    await noHorizontalOverflow(page);
  });
}

test('a tapped instrument does its step, and the work survives a refresh', async ({ page }) => {
  await openPractical(page, 21);
  await startPractical(page);
  const bar = page.locator('.practical-progress progress');
  const tool = (await page.locator('.practical-dock__tool').innerText())
    .trim()
    .replace(px('use_tool', { instrument: '' }), '');
  const instrument = page
    .getByRole('group', { name: px('bench'), exact: true })
    .getByRole('button', { name: tool, exact: true });
  // The next instrument pulses, so it is never "stable": tap it where it is, as a student does.
  const box = (await instrument.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(bar).toHaveAttribute('value', '1');
  await page.reload();
  await expect(bar).toHaveAttribute('value', '1');
});
