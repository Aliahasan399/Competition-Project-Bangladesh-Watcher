import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { liveZeroActiveFeed, routeCap } from './helpers';

const ROUTES = [
  '/',
  '/map',
  '/alerts',
  '/weather',
  '/flood',
  '/air-quality',
  '/earthquakes',
  '/sources',
  '/settings',
];

test.describe('accessibility (axe-core, WCAG 2.2 A/AA)', () => {
  for (const path of ROUTES) {
    test(`axe: ${path} has no serious/critical violations`, async ({ page }) => {
      await routeCap(page, liveZeroActiveFeed());
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 25_000 });
      await page.waitForTimeout(1200);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const serious = results.violations.filter((violation) =>
        ['serious', 'critical'].includes(violation.impact ?? ''),
      );
      const summary = serious.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        nodes: violation.nodes.slice(0, 3).map((node) => node.target.join(' ')),
      }));
      expect(summary, JSON.stringify(summary, null, 2)).toEqual([]);
    });
  }

  test('axe: overview in dark mode and the location picker dialog', async ({ page }) => {
    await routeCap(page, liveZeroActiveFeed());
    await page.addInitScript(() => {
      localStorage.setItem(
        'bw.prefs.v1',
        JSON.stringify({
          version: 1,
          theme: 'dark',
          defaultLocationId: null,
          lastLocationId: null,
          favoriteDistrictIds: [],
          visibleHazards: ['weather', 'air_quality', 'official', 'earthquake', 'flood'],
        }),
      );
    });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.waitForTimeout(1200);
    const home = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      home.violations.filter((violation) => ['serious', 'critical'].includes(violation.impact ?? '')),
    ).toEqual([]);

    await page.getByRole('button', { name: /এলাকা বদলান/ }).click();
    await expect(page.getByRole('dialog', { name: 'এলাকা বেছে নিন' })).toBeVisible();
    await page.waitForTimeout(400);
    const dialog = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      dialog.violations.filter((violation) => ['serious', 'critical'].includes(violation.impact ?? '')),
    ).toEqual([]);
  });
});
