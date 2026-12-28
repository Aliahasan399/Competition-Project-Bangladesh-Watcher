import { expect, test } from '@playwright/test';
import {
  activeCapFeed,
  blockHost,
  collectPageErrors,
  liveZeroActiveFeed,
  routeCap,
  staleZeroActiveFeed,
} from './helpers';

test.describe('routes, shell and responsive layout', () => {
  test('E2E-01 every route renders Bangla-first content without console errors or horizontal overflow', async ({
    page,
  }) => {
    await routeCap(page, liveZeroActiveFeed());
    const errors = await collectPageErrors(page);
    const routes: Array<[string, string | RegExp]> = [
      ['/', 'আজকের সারসংক্ষেপ'],
      ['/map', 'বাংলাদেশের মানচিত্র'],
      ['/alerts', 'সতর্কতা ও হালনাগাদ'],
      ['/weather', /আবহাওয়া — ঢাকা/],
      ['/flood', 'বন্যা ও নদী'],
      ['/air-quality', /বায়ুর গুণমান — ঢাকা/],
      ['/earthquakes', 'ভূমিকম্প'],
      ['/sources', 'তথ্যসূত্র ও স্বচ্ছতা'],
      ['/settings', 'সেটিংস'],
      ['/does-not-exist', 'এই পাতাটি খুঁজে পাওয়া যায়নি'],
    ];
    for (const [path, heading] of routes) {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { level: 1 })).toContainText(heading, { timeout: 25_000 });
      await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      );
      expect(overflow, `horizontal overflow on ${path}`).toBe(false);
      await page.waitForTimeout(300);
    }
    expect(errors).toEqual([]);
  });

  test.describe('mobile 390×844', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test('E2E-24 mobile shell: bottom nav, all-pages sheet, no overflow', async ({ page }) => {
      await routeCap(page, liveZeroActiveFeed());
      const errors = await collectPageErrors(page);
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { level: 1 })).toContainText('আজকের সারসংক্ষেপ');
      const bottomNav = page.getByRole('navigation', { name: 'মোবাইল নেভিগেশন' });
      await expect(bottomNav).toBeVisible();
      await expect(bottomNav.getByRole('link')).toHaveCount(5);
      await expect(page.locator('aside.sidebar')).toBeHidden();

      await page.getByRole('button', { name: 'সব পাতা ও নেভিগেশন খুলুন' }).click();
      const sheet = page.getByRole('dialog', { name: 'সব পাতা' });
      await expect(sheet).toBeVisible();
      await expect(sheet.getByRole('navigation', { name: 'সব পাতা' }).getByRole('link')).toHaveCount(9);
      await sheet
        .getByRole('navigation', { name: 'সব পাতা' })
        .getByRole('link', { name: /সতর্কতা/ })
        .click();
      await expect(page).toHaveURL(/\/alerts$/);
      await expect(page.getByRole('heading', { level: 1 })).toContainText('সতর্কতা ও হালনাগাদ');
      await expect(page.getByRole('dialog', { name: 'সব পাতা' })).toBeHidden();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      );
      expect(overflow).toBe(false);
      expect(errors).toEqual([]);
    });
  });
});

test.describe('location picker and preferences', () => {
  test('E2E-02/03/Bangla+alias search, selection, favourite, Escape restores focus', async ({ page }) => {
    await routeCap(page, liveZeroActiveFeed());
    await page.goto('/weather', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('ঢাকা');

    const switcher = page.getByRole('button', { name: /এলাকা বদলান/ });
    await switcher.click();
    const dialog = page.getByRole('dialog', { name: 'এলাকা বেছে নিন' });
    await expect(dialog).toBeVisible();
    const search = dialog.getByLabel('জেলা বা উপজেলার নাম লিখুন');
    await expect(search).toBeFocused();

    // Bangla and alias search
    await search.fill('কক্সবাজার');
    await expect(dialog.locator('#loc-results .loc-item').first()).toContainText('কক্সবাজার');
    await search.fill('chittagong');
    await expect(dialog.locator('#loc-results .loc-item').first()).toContainText('চট্টগ্রাম');
    await search.fill('bogra');
    await expect(dialog.locator('#loc-results')).toContainText('বগুড়া');
    await search.fill('zzzzzz');
    await expect(dialog).toContainText('কোনো এলাকা পাওয়া যায়নি');
    await dialog.getByRole('button', { name: 'সার্চ মুছুন' }).click();

    // Select Rangpur district (not an upazila with a similar name)
    await search.fill('Rangpur');
    const rangpurDistrict = dialog
      .locator('#loc-results button.loc-item')
      .filter({ hasText: 'জেলা' })
      .filter({ hasText: 'রংপুর' })
      .first();
    await expect(rangpurDistrict).toBeVisible();
    // Favourite it before selecting (star toggles local preference only)
    const row = rangpurDistrict.locator('xpath=..');
    await row.getByRole('button', { name: /প্রিয় এলাকায় যোগ করুন/ }).click();
    await rangpurDistrict.click();

    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/loc=BGD/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('রংপুর');
    await expect(page.getByRole('button', { name: /এলাকা বদলান/ })).toContainText('রংপুর');
    await expect(page.getByRole('button', { name: /এলাকা বদলান/ })).toBeFocused();

    // Favourite persists and shows in the picker and settings
    await page.getByRole('button', { name: /এলাকা বদলান/ }).click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('প্রিয় এলাকা').first()).toBeVisible();
    await expect(dialog.locator('#loc-results')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: /এলাকা বদলান/ })).toBeFocused();

    // Reload keeps the preferred location list in Settings
    await page.goto('/settings', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('প্রিয় এলাকা').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /রংপুর প্রিয় এলাকা থেকে সরান/ })).toBeVisible();
    await page.getByRole('button', { name: /রংপুর প্রিয় এলাকা থেকে সরান/ }).click();
    await expect(page.getByText('এখনো কোনো প্রিয় জেলা নেই।')).toBeVisible();
  });

  test('E2E-06 default district in Settings controls the unparameterised route', async ({ page }) => {
    await routeCap(page, liveZeroActiveFeed());
    await page.goto('/settings', { waitUntil: 'domcontentloaded' });
    await page.getByLabel('ডিফল্ট জেলা').selectOption({ label: 'রংপুর (Rangpur)' });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('button', { name: /এলাকা বদলান/ })).toContainText('রংপুর');
    await expect(page.getByRole('heading', { name: 'আজকের সারসংক্ষেপ' })).toBeVisible();
    await expect(page.locator('.situation-strip')).toContainText('রংপুর');
    // Explicit ?loc= overrides the default
    await page.goto('/?loc=BGD.003.001', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('button', { name: /এলাকা বদলান/ })).toContainText('ঢাকা');
    await expect(page.getByRole('button', { name: /এলাকা বদলান/ })).not.toContainText('রংপুর');
  });

  test('E2E-19 settings: theme persists and dashboard hazard visibility toggles', async ({ page }) => {
    await routeCap(page, liveZeroActiveFeed());
    await page.goto('/settings', { waitUntil: 'domcontentloaded' });
    await page.getByRole('radio', { name: /^গাঢ়/ }).check();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByRole('radio', { name: /^গাঢ়/ })).toBeChecked();

    // Hide weather hazard
    const weatherCheckbox = page.getByRole('checkbox', { name: /^আবহাওয়া/ });
    await weatherCheckbox.uncheck();
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('আজকের সারসংক্ষেপ');
    await expect(page.getByRole('region', { name: 'আবহাওয়া' })).toHaveCount(0);
    await expect(page.getByRole('region', { name: 'বায়ুর গুণমান' })).toBeVisible();

    // Show it again
    await page.goto('/settings', { waitUntil: 'domcontentloaded' });
    await page.getByRole('checkbox', { name: /^আবহাওয়া/ }).check();
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('region', { name: 'আবহাওয়া' })).toBeVisible();

    // Clear-data dialog opens and cancels without wiping preferences
    await page.goto('/settings', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /স্থানীয় তথ্য মুছুন/ }).click();
    const confirmDialog = page.getByRole('dialog', { name: 'স্থানীয় তথ্য মুছবেন?' });
    await expect(confirmDialog).toBeVisible();
    await expect(confirmDialog).toContainText('স্থানীয় সব পছন্দ ও সংরক্ষিত সর্বশেষ তথ্য মুছে যাবে। চালিয়ে যাবেন?');
    await confirmDialog.getByRole('button', { name: 'বাতিল' }).click();
    await expect(confirmDialog).toBeHidden();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });
});

test.describe('BMD CAP safety states (controlled proxy fixtures)', () => {
  test('E2E-11 live zero-active feed shows scoped copy, caveat, BMD link and expired bulletins; never all-clear', async ({
    page,
  }) => {
    await routeCap(page, liveZeroActiveFeed());
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const alertsCard = page.getByRole('region', { name: 'সরকারি সতর্কতা' });
    await expect(alertsCard).toContainText('BMD CAP ফিডের সর্বশেষ ৫টি আইটেমের মধ্যে সক্রিয় সতর্কতা পাওয়া যায়নি');
    await expect(alertsCard).toContainText('এটি পুরো দেশে কোনো সতর্কতা নেই এমন নিশ্চয়তা নয়');
    await expect(alertsCard.getByRole('link', { name: /BMD CAP পূর্ণ তালিকা/ }).first()).toHaveAttribute(
      'href',
      'https://cap.bmd.gov.bd/bmd-cap-alerts/',
    );
    await expect(alertsCard.getByRole('link', { name: /BMD CAP পূর্ণ তালিকা/ }).first()).toHaveAttribute(
      'rel',
      /noopener/,
    );
    await expect(page.locator('body')).not.toContainText('সব নিরাপদ');
    await expect(page.locator('body')).not.toContainText('সারাদেশে কোনো সতর্কতা নেই');
    await expect(page.getByText('CAP এলাকা দেখানো হচ্ছে না')).toBeVisible();

    await page.goto('/alerts', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('সাম্প্রতিক মেয়াদোত্তীর্ণ বুলেটিন নিচে আলাদা করে দেখানো হয়েছে।')).toBeVisible();
    const summary = page.locator('.summary-count');
    await expect(summary.nth(0)).toContainText('০');
    await expect(summary.nth(1)).toContainText('০');

    const bulletin = page.locator('article.alert-card[data-kind="expired"]').first();
    await expect(bulletin).toContainText('মেয়াদোত্তীর্ণ');
    await expect(bulletin).toContainText('সরকারি বুলেটিন');
    await bulletin.getByRole('button', { name: /বিস্তারিত পড়ুন/ }).click();
    const english = bulletin.locator('[lang="en"]');
    await expect(english).toBeVisible();
    await expect(english).toContainText('Official English text (original)');
    await expect(bulletin.getByRole('link', { name: /মূল সূত্রে দেখুন/ })).toHaveAttribute('rel', /noopener/);

    // Map: warning layer disabled with explanation, no polygons
    await page.goto('/map', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#layer-warnings')).toBeDisabled();
    await expect(page.locator('label[for="layer-warnings"]')).toContainText(
      'CAP ফিডের সর্বশেষ ৫টির মধ্যে সক্রিয় সতর্কতা নেই',
    );
  });

  test('E2E-10 confirmed active fixture: count, card, enabled warning layer and exactly one extra map polygon', async ({
    page,
  }) => {
    await routeCap(page, activeCapFeed());
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const alertsCard = page.getByRole('region', { name: 'সরকারি সতর্কতা' });
    await expect(alertsCard).toContainText('নিশ্চিত সক্রিয় সতর্কতা রয়েছে');
    await expect(alertsCard).toContainText('ঢাকা অঞ্চলের জন্য ঘূর্ণিঝড় সতর্কতা');
    await expect(page.getByText('১টি নিশ্চিত সতর্কতার এলাকা')).toBeVisible();

    await page.goto('/alerts', { waitUntil: 'domcontentloaded' });
    const summary = page.locator('.summary-count');
    await expect(summary.nth(0)).toContainText('১');
    const confirmed = page.locator('article.alert-card[data-kind="confirmed"]').first();
    await expect(confirmed).toContainText('নিশ্চিত সক্রিয়');
    await expect(confirmed).toContainText('ঢাকা অঞ্চলের জন্য ঘূর্ণিঝড় সতর্কতা');
    await expect(confirmed).toContainText('নিরাপদ স্থানে আশ্রয় নিন');

    await page.goto('/map', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#layer-warnings')).toBeEnabled();
    await expect(page.locator('#layer-warnings')).toBeChecked();
    await expect(page.locator('label[for="layer-warnings"]')).toContainText('নিশ্চিত সক্রিয় ১টি');
    // Non-interactive vector paths = 8 division outlines + 1 confirmed CAP polygon.
    const nonInteractivePaths = page.locator('.leaflet-overlay-pane path:not(.leaflet-interactive)');
    await expect(nonInteractivePaths).toHaveCount(9);
    await page.locator('label[for="layer-warnings"]').click();
    await expect(nonInteractivePaths).toHaveCount(8);
    await expect(page.locator('body')).not.toContainText('সব নিরাপদ');
  });

  test('E2E-29 stale feed with snapshot never shows a confirmed count, polygons or a zero-active claim', async ({
    page,
  }) => {
    await routeCap(page, staleZeroActiveFeed());
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const alertsCard = page.getByRole('region', { name: 'সরকারি সতর্কতা' });
    await expect(alertsCard).toContainText('ফিড এখন যাচাইকৃত নয়');
    await expect(alertsCard).toContainText('CAP ফিডের সর্বশেষ যাচাই');
    await expect(alertsCard).not.toContainText('নিশ্চিত সক্রিয় সতর্কতা রয়েছে');
    await expect(page.getByText('CAP এলাকা দেখানো হচ্ছে না')).toBeVisible();

    await page.goto('/map', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#layer-warnings')).toBeDisabled();
    await expect(page.locator('label[for="layer-warnings"]')).toContainText('CAP ফিড যাচাইকৃত নয়');
    await expect(page.locator('.leaflet-overlay-pane path:not(.leaflet-interactive)')).toHaveCount(8);
  });

  test('CAP proxy 502 with no snapshot shows unavailable state, not zero active', async ({ page }) => {
    await routeCap(page, { error: { code: 'cap_upstream_unavailable' } }, 502);
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const alertsCard = page.getByRole('region', { name: 'সরকারি সতর্কতা' });
    await expect(alertsCard).toContainText('BMD CAP সতর্কতা এখন পাওয়া যাচ্ছে না');
    await expect(alertsCard).not.toContainText('সর্বশেষ ৫টি আইটেমের মধ্যে সক্রিয় সতর্কতা পাওয়া যায়নি');
    await expect(alertsCard).not.toContainText('নিশ্চিত সক্রিয় সতর্কতা রয়েছে');
    await expect(page.getByText('CAP এলাকা দেখানো হচ্ছে না')).toBeVisible();
  });
});

test.describe('alerts, charts and provider failures', () => {
  test('E2E-12 alert filters update the URL, counts and survive reload; flood shows FFWC link-out state', async ({
    page,
  }) => {
    await routeCap(page, liveZeroActiveFeed());
    await page.goto('/alerts', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('সতর্কতা ও হালনাগাদ');

    const officialChip = page.getByRole('button', { name: /^সরকারি/ });
    await officialChip.click();
    await expect(page).toHaveURL(/type=official/);
    await expect(officialChip).toHaveAttribute('aria-pressed', 'true');
    const cards = page.locator('article.alert-card');
    await expect(cards.first()).toBeVisible();
    for (const kind of await cards.evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute('data-kind')),
    )) {
      expect(['confirmed', 'unverified', 'upcoming', 'expired']).toContain(kind);
    }
    // Only the 10 Dec expired bulletin falls in the 30-day window.
    await expect(cards).toHaveCount(1);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('button', { name: /^সরকারি/ })).toHaveAttribute('aria-pressed', 'true');
    await expect(page).toHaveURL(/type=official/);

    const floodChip = page.getByRole('button', { name: /^বন্যা ও নদী/ });
    await floodChip.click();
    await expect(page).toHaveURL(/type=flood/);
    await expect(
      page.getByRole('heading', { name: 'FFWC-এর নদীর তথ্য এই মুহূর্তে যুক্ত করা যায়নি' }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: /FFWC-তে দেখুন/ })).toHaveAttribute(
      'href',
      'https://ffwc.gov.bd/app',
    );
    await page.getByRole('button', { name: 'সব সতর্কতা দেখুন' }).click();
    await expect(page).not.toHaveURL(/type=flood/);

    // Range switch syncs to URL
    await page.getByRole('button', { name: '২৪ ঘণ্টা' }).click();
    await expect(page).toHaveURL(/range=24h/);
    await expect(page.getByRole('button', { name: '২৪ ঘণ্টা' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('E2E-14/15 weather and air pages: model notes, chart/table toggle and table row counts', async ({
    page,
  }) => {
    await routeCap(page, liveZeroActiveFeed());
    await page.goto('/weather', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('আবহাওয়া — ঢাকা');
    await expect(
      page.getByText('পূর্বাভাস ও বর্তমান মান মডেলভিত্তিক; স্থানীয় স্টেশনের সরাসরি পাঠ নয়।').first(),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'বর্তমান অবস্থা (মডেল)' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'পাঁচ দিনের পূর্বাভাস' })).toBeVisible();
    await expect(page.locator('.forecast-day')).toHaveCount(5);
    await page.getByRole('button', { name: /তালিকায় দেখুন/ }).click();
    await expect(page.getByRole('button', { name: /চার্টে দেখুন/ })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.table-scroll table.data-table tbody tr')).toHaveCount(48);
    await page.getByRole('button', { name: /চার্টে দেখুন/ }).click();
    await expect(page.locator('.recharts-surface').first()).toBeVisible();

    await page.goto('/air-quality', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('বায়ুর গুণমান — ঢাকা');
    await expect(
      page.getByText('CAMS global মডেলের প্রায় ৪৫ কিমি গ্রিড; স্থানীয় মনিটরিং স্টেশনের পাঠ নয়।').first(),
    ).toBeVisible();
    await expect(page.locator('.pollutant')).toHaveCount(6);
    await expect(page.getByRole('link', { name: 'পরিবেশ অধিদপ্তর (DoE)' })).toHaveAttribute(
      'href',
      'https://doe.gov.bd/',
    );
    await page.getByRole('button', { name: /তালিকায় দেখুন/ }).click();
    const rows = page.getByRole('table').first().locator('tbody tr');
    expect(await rows.count()).toBeGreaterThan(12);
    expect(await rows.count()).toBeLessThanOrEqual(72);
  });

  test('E2E-16 flood page has no river numbers and offers three official links plus helplines', async ({
    page,
  }) => {
    await routeCap(page, liveZeroActiveFeed());
    await page.goto('/flood', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('বন্যা ও নদী');
    await expect(
      page.getByText('FFWC-এর নদীর পানির স্তর বা বন্যার পূর্বাভাস এই অ্যাপে সরাসরি যুক্ত নেই।').first(),
    ).toBeVisible();
    await expect(
      page
        .locator('.grid-3')
        .first()
        .getByRole('link', { name: /সূত্রে দেখুন/ }),
    ).toHaveCount(3);
    await expect(page.getByRole('link', { name: /FFWC ওয়েব অ্যাপ/ })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /৯৯৯-এ কল করুন/ })).toHaveAttribute('href', 'tel:999');
    await expect(page.getByRole('link', { name: /১০৯০ দুর্যোগ তথ্য/ })).toHaveAttribute('href', 'tel:1090');
    await expect(page.getByText('GloFAS কেন নেই:')).toBeVisible();
  });

  test('E2E-17 earthquakes page: coverage caveat, filters, links', async ({ page }) => {
    await routeCap(page, liveZeroActiveFeed());
    await page.goto('/earthquakes', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('ভূমিকম্প');
    await expect(
      page.getByText(/USGS-এর M2\.5\+ ফিড ও বাংলাদেশ অঞ্চলের ৯০ দিনের তালিকা/).first(),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: /বাংলাদেশ ও ৫০০ কিমি/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.getByRole('button', { name: /বৈশ্বিক M2\.5\+ ৭ দিন/ }).click();
    await expect(page).toHaveURL(/feed=global/);
    await page.getByRole('group', { name: 'সর্বনিম্ন মাত্রা' }).getByRole('button', { name: 'M4.5+' }).click();
    await expect(page).toHaveURL(/min=4\.5/);
    await page.getByRole('group', { name: 'সাজানোর ক্রম' }).getByRole('button', { name: 'নিকটতম' }).click();
    await expect(page).toHaveURL(/sort=nearest/);
    // Reset back to regional and verify coverage/limitations and source footer exist
    await page.getByRole('button', { name: /বাংলাদেশ ও ৫০০ কিমি/ }).click();
    await page.getByRole('group', { name: 'সর্বনিম্ন মাত্রা' }).getByRole('button', { name: 'M2.5+' }).click();
    await expect(page.getByRole('heading', { name: 'সূত্র ও সীমাবদ্ধতা' })).toBeVisible();
    await expect(page.locator('.source-footer').first()).toContainText('USGS Earthquake Hazards Program');
  });

  test('E2E-20 weather provider failure is honest, offers retry + official link, and leaves CAP live', async ({
    page,
  }) => {
    await routeCap(page, liveZeroActiveFeed());
    await blockHost(page, 'api.open-meteo.com', 503);
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'আবহাওয়ার তথ্য এখন পাওয়া যাচ্ছে না' })).toBeVisible({
      timeout: 25_000,
    });
    await expect(page.getByRole('heading', { name: 'বায়ুর গুণমানের তথ্য পাওয়া যাচ্ছে না' })).toBeVisible();
    await expect(page.getByRole('button', { name: /আবার চেষ্টা করুন/ }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /BMD পূর্বাভাস/ })).toBeVisible();
    await expect(page.getByRole('region', { name: 'সরকারি সতর্কতা' })).toContainText(
      'সর্বশেষ ৫টি আইটেমের মধ্যে সক্রিয় সতর্কতা পাওয়া যায়নি',
    );
    await expect(page.getByRole('heading', { level: 1 })).toContainText('আজকের সারসংক্ষেপ');
  });

  test('E2E-18 sources page lists provider statuses, FFWC as not connected, and licences', async ({
    page,
  }) => {
    await routeCap(page, liveZeroActiveFeed());
    await page.goto('/sources', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('তথ্যসূত্র ও স্বচ্ছতা');
    const table = page.locator('table.data-table').first();
    await expect(table).toContainText('FFWC নদীর তথ্য');
    await expect(table).toContainText('সংযুক্ত নয় — সরকারি সূত্রে দেখুন');
    await expect(table).toContainText('BMD CAP সতর্কতা');
    await expect(page.getByText('অ্যাট্রিবিউশন ও লাইসেন্স নিবন্ধ')).toBeVisible();
    await expect(
      page
        .getByText(/OCHA ROAP \/ Bangladesh Bureau of Statistics \(BBS\), COD-AB Bangladesh v01, CC BY-IGO/)
        .first(),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'সক্রিয় তথ্যসূত্র' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'সংযুক্ত নয় / বাতিল' })).toBeVisible();
  });
});
