#!/usr/bin/env node
/**
 * Read-only production verification for Bangladesh Watcher.
 * Usage: node scripts/verify-production.mjs [baseUrl] [outDir]
 * Writes live-report.json + screenshots. Never mutates remote state.
 */
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const base = (process.argv[2] ?? 'https://bangladesh-watcher.vercel.app').replace(/\/$/, '');
const outDir = process.argv[3] ?? 'docs/qa/screenshots-live';
fs.mkdirSync(outDir, { recursive: true });

const ROUTES = [
  ['/', 'overview'],
  ['/map', 'map'],
  ['/alerts', 'alerts'],
  ['/weather', 'weather'],
  ['/air-quality', 'air-quality'],
  ['/earthquakes', 'earthquakes'],
  ['/flood', 'flood'],
  ['/sources', 'sources'],
  ['/settings', 'settings'],
  ['/definitely-missing-route', 'not-found'],
];

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1366, height: 900 },
  locale: 'bn-BD',
  timezoneId: 'Asia/Dhaka',
  serviceWorkers: 'allow',
});
const page = await context.newPage();

const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];
const providerResponses = new Map();
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 300));
});
page.on('pageerror', (error) => pageErrors.push(String(error).slice(0, 300)));
page.on('requestfailed', (request) => {
  const failure = request.failure()?.errorText ?? '';
  if (!failure.includes('ERR_ABORTED'))
    failedRequests.push(`${request.method()} ${request.url().slice(0, 120)} ${failure}`);
});
page.on('response', (response) => {
  const url = response.url();
  const match = url.match(/^https:\/\/([^/]+)(\/[^?]*)?/);
  if (!match) return;
  const host = match[1];
  if (!/open-meteo\.com$|usgs\.gov$/.test(host) && !url.startsWith(base + '/api/')) return;
  const key = `${host}${match[2] ?? ''}`;
  providerResponses.set(key, { host, path: match[2] ?? '', status: response.status() });
});

const routeReports = [];
for (const [route, slug] of ROUTES) {
  const beforeConsole = consoleErrors.length;
  const beforePage = pageErrors.length;
  const response = await page.goto(base + route, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await page.getByRole('heading', { level: 1 }).waitFor({ state: 'visible', timeout: 30_000 });
  // Give live provider queries time to settle (success or honest error state).
  if (route === '/') {
    await page
      .locator('.weather-hero-main')
      .waitFor({ state: 'visible', timeout: 30_000 })
      .catch(() => {});
    await page.waitForTimeout(1800);
  } else {
    await page.waitForTimeout(2600);
  }
  const details = await page.evaluate(() => {
    const text = (selector) =>
      document.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 220) ?? null;
    return {
      h1: text('h1'),
      lang: document.documentElement.lang,
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      weather: text('.weather-hero-main'),
      weatherError: document.body.innerText.includes('আবহাওয়ার তথ্য এখন পাওয়া যাচ্ছে না'),
      airCard: text('[aria-labelledby="air-card-title"]'),
      capCard: text('[aria-labelledby="alerts-card-title"]'),
      mapPreview: Boolean(document.querySelector('.leaflet-container')),
      alertCards: document.querySelectorAll('article.alert-card').length,
      summaryCounts: Array.from(document.querySelectorAll('.summary-count strong')).map((el) =>
        el.textContent?.trim(),
      ),
      quakeItems: document.querySelectorAll('.list-reset > li article').length,
      forecastDays: document.querySelectorAll('.forecast-day').length,
      pollutants: document.querySelectorAll('.pollutant').length,
      sourceFooter: text('.source-footer'),
      heading: document.title,
    };
  });
  const screenshot = path.join(outDir, `live-${slug}.png`);
  await page.screenshot({ path: screenshot });
  routeReports.push({
    route,
    httpStatus: response?.status() ?? null,
    ...details,
    newConsoleErrors: consoleErrors.slice(beforeConsole),
    newPageErrors: pageErrors.slice(beforePage),
    screenshot,
  });
  console.log(
    `${route.padEnd(26)} status=${response?.status()} h1=${details.h1} overflow=${details.overflow} alerts=${details.alertCards} weather=${details.weather ? 'ok' : details.weatherError ? 'error-state' : 'pending'}`,
  );
}

// PWA + service worker + cache verification on the live origin.
await page.goto(base + '/', { waitUntil: 'domcontentloaded', timeout: 60_000 });
await page.getByRole('heading', { level: 1 }).waitFor({ state: 'visible', timeout: 30_000 });
const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
const manifestResponse = await context.request.get(
  new URL(manifestHref ?? '/manifest.webmanifest', base).toString(),
);
const manifest = await manifestResponse.json();
const iconStatuses = [];
for (const icon of manifest.icons ?? []) {
  const iconResponse = await context.request.get(new URL(icon.src, base).toString());
  iconStatuses.push({ src: icon.src, sizes: icon.sizes, status: iconResponse.status() });
}
let swState = null;
try {
  swState = await page.evaluate(async () => {
    const ready = await navigator.serviceWorker.ready;
    return ready.active?.state ?? null;
  });
  await page.waitForTimeout(1200);
} catch (error) {
  swState = `error: ${String(error).slice(0, 120)}`;
}
await page.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 });
await page.getByRole('heading', { level: 1 }).waitFor({ state: 'visible', timeout: 30_000 });
await page.waitForTimeout(1500);
const swController = await page.evaluate(() => Boolean(navigator.serviceWorker.controller));
const cacheInfo = await page.evaluate(async () => {
  const names = await caches.keys();
  const paths = [];
  for (const name of names) {
    const cache = await caches.open(name);
    for (const request of await cache.keys()) paths.push(new URL(request.url).pathname);
  }
  return { names, paths };
});

// Offline reload: shell must come from the service worker; CAP must never look confirmed.
let offline = null;
try {
  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 45_000 });
  await page.getByRole('heading', { level: 1 }).waitFor({ state: 'visible', timeout: 25_000 });
  await page.waitForTimeout(3000);
  const offlineState = await page.evaluate(() => {
    const cap = document.querySelector('[aria-labelledby="alerts-card-title"]')?.textContent ?? '';
    return {
      h1: document.querySelector('h1')?.textContent?.trim() ?? null,
      offlineBanner: document.body.innerText.includes('আপনি অফলাইনে আছেন'),
      capShowsConfirmedCount: cap.includes('নিশ্চিত সক্রিয় সতর্কতা রয়েছে'),
      capText: cap.replace(/\s+/g, ' ').trim().slice(0, 200),
    };
  });
  offline = offlineState;
  await page.screenshot({ path: path.join(outDir, 'live-offline-home.png') });
} catch (error) {
  offline = { error: String(error).slice(0, 200) };
} finally {
  await context.setOffline(false);
}

const homeResponse = await context.request.get(base + '/');
const report = {
  verifiedAt: new Date().toISOString(),
  base,
  routes: routeReports,
  consoleErrors,
  pageErrors,
  failedRequests,
  providers: [...providerResponses.values()],
  homeHeaders: {
    status: homeResponse.status(),
    csp: homeResponse.headers()['content-security-policy'] ?? null,
    xContentTypeOptions: homeResponse.headers()['x-content-type-options'] ?? null,
    xFrameOptions: homeResponse.headers()['x-frame-options'] ?? null,
    referrerPolicy: homeResponse.headers()['referrer-policy'] ?? null,
    permissionsPolicy: homeResponse.headers()['permissions-policy'] ?? null,
  },
  pwa: {
    manifestStatus: manifestResponse.status(),
    manifestName: manifest.name,
    manifestDisplay: manifest.display,
    manifestStartUrl: manifest.start_url,
    icons: iconStatuses,
    serviceWorkerState: swState,
    serviceWorkerController: swController,
    cacheNames: cacheInfo.names,
    cachedPathCount: cacheInfo.paths.length,
    cachedIndex: cacheInfo.paths.includes('/index.html'),
    cachedApiPaths: cacheInfo.paths.filter((p) => p.startsWith('/api/')),
  },
  offline,
};
fs.writeFileSync(path.join(outDir, 'live-report.json'), JSON.stringify(report, null, 2));
await browser.close();
console.log(
  JSON.stringify({
    routes: routeReports.length,
    consoleErrors: consoleErrors.length,
    pageErrors: pageErrors.length,
    failedRequests: failedRequests.length,
    providers: [...new Set([...providerResponses.values()].map((p) => `${p.host} ${p.status}`))],
    swState,
    swController,
    cachedIndex: report.pwa.cachedIndex,
    cachedApiPaths: report.pwa.cachedApiPaths,
    offline,
    report: path.join(outDir, 'live-report.json'),
  }),
);
