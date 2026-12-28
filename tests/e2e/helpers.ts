import type { Page, Route } from '@playwright/test';
import realFeed from '../../src/test/fixtures/cap/real-bmd-cap-2026-12-27.json' with { type: 'json' };

const BMD_LANDING = 'https://cap.bmd.gov.bd/bmd-cap-alerts/';

export function liveZeroActiveFeed(): unknown {
  return { ...realFeed, fetchedAt: new Date().toISOString() };
}

export function staleZeroActiveFeed(): unknown {
  return { ...realFeed, fetchedAt: new Date(Date.now() - 45 * 60_000).toISOString() };
}

export function activeCapFeed(): unknown {
  const now = Date.now();
  const iso = (offsetMs: number) => new Date(now + offsetMs).toISOString();
  const ring: Array<[number, number]> = [
    [90.2, 23.65],
    [90.62, 23.65],
    [90.62, 24.05],
    [90.2, 24.05],
    [90.2, 23.65],
  ];
  const baseInfo = {
    category: 'Met',
    severity: 'severe',
    urgency: 'immediate',
    certainty: 'likely',
    effectiveAt: iso(-5 * 60_000),
    onsetAt: null,
    expiresAt: iso(6 * 3_600_000),
    areas: [{ description: 'ঢাকা ও আশপাশের এলাকা', polygons: [{ coordinates: ring }] }],
  };
  return {
    fetchedAt: iso(0),
    sourceUpdatedAt: iso(-60_000),
    feedTitle: 'BMD CAP Alert (E2E fixture)',
    copyright: 'public domain',
    feedItemCount: 1,
    warnings: [],
    alerts: [
      {
        id: 'e2e-active-001',
        source: 'bmd-cap',
        feedTitle: 'ঘূর্ণিঝড় সতর্কতা (E2E)',
        rssPublishedAt: iso(-10 * 60_000),
        status: 'actual',
        messageType: 'alert',
        scope: 'public',
        references: [],
        sentAt: iso(-10 * 60_000),
        primaryInfoLanguage: 'bn-bd',
        webUrl: BMD_LANDING,
        capUrl: 'https://cap.bmd.gov.bd/api/cap/e2e-active-001.xml',
        detailStatus: 'complete',
        infos: [
          {
            ...baseInfo,
            language: 'en-us',
            event: 'Cyclone Warning',
            headline: 'Cyclone warning for Dhaka region (E2E fixture)',
            description: 'English E2E fixture description for the cyclone warning.',
            instruction: 'Move to a safe shelter.',
            areas: [{ description: 'Dhaka and surrounding areas', polygons: [{ coordinates: ring }] }],
          },
          {
            ...baseInfo,
            language: 'bn-bd',
            event: 'ঘূর্ণিঝড় সতর্কতা',
            headline: 'ঢাকা অঞ্চলের জন্য ঘূর্ণিঝড় সতর্কতা (ই২ই ফিক্সচার)',
            description: 'ই২ই পরীক্ষার জন্য তৈরি বাংলা সতর্কবার্তার বিবরণ। এটি বাস্তব সতর্কতা নয়।',
            instruction: 'নিরাপদ স্থানে আশ্রয় নিন।',
          },
        ],
      },
    ],
  };
}

export async function routeCap(page: Page, body: unknown, status = 200): Promise<void> {
  // Use the browser-context router so requests that pass through the
  // production service worker are intercepted too.
  await page.context().route('**/api/bmd-cap', async (route: Route) => {
    await route.fulfill({
      status,
      contentType: 'application/json; charset=utf-8',
      headers: { 'cache-control': 'no-store' },
      body: JSON.stringify(body),
    });
  });
}

/** Fulfill third-party requests with a controlled failure status. */
export async function blockHost(page: Page, hostFragment: string, status = 503): Promise<void> {
  await page.context().route(
    (url) => url.hostname.includes(hostFragment),
    async (route) => {
      await route.fulfill({ status, contentType: 'application/json', body: '{"error":true}' });
    },
  );
}

export async function collectPageErrors(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text().slice(0, 300)}`);
  });
  return errors;
}
