import { expect, test } from '@playwright/test';

test.describe('PWA: manifest, icons and service worker', () => {
  test.use({ serviceWorkers: 'allow' });

  test('E2E-22 manifest is valid, icons resolve, service worker controls the page and never caches /api', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('আজকের সারসংক্ষেপ', {
      timeout: 25_000,
    });

    const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
    expect(manifestHref).toBeTruthy();
    const manifestUrl = new URL(manifestHref!, page.url()).toString();
    const manifestResponse = await page.request.get(manifestUrl);
    expect(manifestResponse.status()).toBe(200);
    const manifest = (await manifestResponse.json()) as {
      name: string;
      short_name: string;
      start_url: string;
      display: string;
      lang: string;
      theme_color: string;
      icons: Array<{ src: string; sizes: string; type: string; purpose?: string }>;
    };
    expect(manifest.name).toContain('বাংলাদেশ ওয়াচার');
    expect(manifest.short_name).toContain('বাংলাদেশ ওয়াচার');
    expect(manifest.start_url).toBe('/');
    expect(manifest.display).toBe('standalone');
    expect(manifest.lang).toBe('bn');
    expect(manifest.theme_color.toLowerCase()).toBe('#0b5d52');
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3);
    expect(manifest.icons.some((icon) => icon.sizes === '512x512')).toBe(true);
    for (const icon of manifest.icons) {
      const iconResponse = await page.request.get(new URL(icon.src, page.url()).toString());
      expect(iconResponse.status(), icon.src).toBe(200);
      expect(iconResponse.headers()['content-type']).toContain('image/png');
    }

    await expect
      .poll(
        async () =>
          page.evaluate(async () => {
            const ready = await navigator.serviceWorker.ready;
            return ready.active?.state ?? null;
          }),
        { timeout: 20_000 },
      )
      .toBe('activated');
    const registration = await page.evaluate(async () => {
      const ready = await navigator.serviceWorker.ready;
      return { state: ready.active?.state ?? null, scriptURL: ready.active?.scriptURL ?? null };
    });
    expect(registration.state).toBe('activated');
    expect(registration.scriptURL).toContain('service-worker.js');

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect
      .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 15_000 })
      .toBe(true);

    const cacheState = await page.evaluate(async () => {
      const names = await caches.keys();
      const paths: string[] = [];
      for (const name of names) {
        const cache = await caches.open(name);
        for (const request of await cache.keys()) paths.push(new URL(request.url).pathname);
      }
      return { names, paths };
    });
    expect(
      cacheState.names.some((name) => name.includes('workbox-precache') || name.includes('precache')),
    ).toBe(true);
    expect(cacheState.paths).toContain('/index.html');
    expect(cacheState.paths.some((path) => path.startsWith('/api/'))).toBe(false);

    // The SW must serve the app shell on an offline reload; live data then falls back to honest offline/error states.
    await page.context().setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('আজকের সারসংক্ষেপ', {
      timeout: 20_000,
    });
    await expect(
      page.getByText('আপনি অফলাইনে আছেন — সর্বশেষ সংরক্ষিত তথ্য দেখানো হচ্ছে, যা পুরোনো হতে পারে।').first(),
    ).toBeVisible();
    // CAP must not claim a confirmed count or all-clear while offline.
    const alertsCard = page.getByRole('region', { name: 'সরকারি সতর্কতা' });
    await expect(alertsCard).not.toContainText('নিশ্চিত সক্রিয় সতর্কতা রয়েছে');
    await page.context().setOffline(false);
  });
});
