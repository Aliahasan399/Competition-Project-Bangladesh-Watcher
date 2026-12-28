#!/usr/bin/env node
/**
 * QA smoke runner: visits every route at desktop + mobile widths, records
 * console/page errors, failed requests, horizontal overflow, and screenshots.
 * Usage: node scripts/qa-smoke.mjs http://127.0.0.1:5173 docs/qa/screenshots
 */
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const base = process.argv[2] ?? 'http://127.0.0.1:5173';
const outDir = process.argv[3] ?? 'docs/qa/screenshots';
const routes = [
  '/',
  '/map',
  '/alerts',
  '/weather',
  '/flood',
  '/air-quality',
  '/earthquakes',
  '/sources',
  '/settings',
  '/no-such-page',
];
const viewports = [
  { name: 'desktop', width: 1366, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];

fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const report = [];

for (const viewport of viewports) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    locale: 'bn-BD',
  });
  for (const route of routes) {
    const page = await context.newPage();
    const consoleErrors = [];
    const pageErrors = [];
    const failed = [];
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 300));
    });
    page.on('pageerror', (error) => pageErrors.push(String(error).slice(0, 300)));
    page.on('requestfailed', (request) => {
      const failure = request.failure()?.errorText ?? '';
      if (!failure.includes('ERR_ABORTED'))
        failed.push(`${request.method()} ${request.url().slice(0, 140)} ${failure}`);
    });
    let status = null;
    try {
      const response = await page.goto(base + route, { waitUntil: 'domcontentloaded', timeout: 45000 });
      status = response?.status() ?? null;
      await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(1800);
    } catch (error) {
      pageErrors.push(`NAV: ${String(error).slice(0, 200)}`);
    }
    const slug = route === '/' ? 'overview' : route.replace(/^\//, '').replace(/[^a-z0-9-]/gi, '-');
    const file = path.join(outDir, `${viewport.name}-${slug}.png`);
    await page.screenshot({ path: file, fullPage: false }).catch(() => {});
    const metrics = await page
      .evaluate(() => ({
        title: document.title,
        h1: document.querySelector('h1')?.textContent?.trim().slice(0, 120) ?? null,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        bodyText: document.body.innerText.length,
        hasMain: Boolean(document.querySelector('main#main-content')),
      }))
      .catch(() => null);
    report.push({
      viewport: viewport.name,
      route,
      status,
      ...metrics,
      overflow: metrics ? metrics.scrollWidth > metrics.clientWidth + 1 : null,
      consoleErrors,
      pageErrors,
      failed,
      screenshot: file,
    });
    await page.close();
  }
  await context.close();
}
await browser.close();
fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
for (const row of report) {
  const flags = [
    row.overflow ? 'OVERFLOW' : '',
    row.consoleErrors.length ? `console:${row.consoleErrors.length}` : '',
    row.pageErrors.length ? `pageerr:${row.pageErrors.length}` : '',
    row.failed.length ? `failed:${row.failed.length}` : '',
  ]
    .filter(Boolean)
    .join(' ');
  console.log(
    `${row.viewport.padEnd(7)} ${row.route.padEnd(16)} status=${row.status} h1=${row.h1} text=${row.bodyText} w=${row.scrollWidth}/${row.clientWidth} ${flags}`,
  );
}
