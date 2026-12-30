#!/usr/bin/env node
/**
 * Records a real, unedited walkthrough of the production build with live data
 * (no mocked APIs, no composited UI). Output: docs/delivery/demo/*.webm
 * Usage: node scripts/record-demo.mjs http://127.0.0.1:4173
 */
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const base = process.argv[2] ?? 'http://127.0.0.1:4173';
const outDir = path.resolve('docs/delivery/demo');
fs.mkdirSync(outDir, { recursive: true });
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-demo-'));

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  recordVideo: { dir: tmpDir, size: { width: 1280, height: 720 } },
  locale: 'bn-BD',
  timezoneId: 'Asia/Dhaka',
  colorScheme: 'light',
  serviceWorkers: 'block',
  reducedMotion: 'no-preference',
});

const started = Date.now();
const log = (step) => console.log(`[${((Date.now() - started) / 1000).toFixed(1)}s] ${step}`);
const wait = (page, ms) => page.waitForTimeout(Math.round(ms * 0.5));
const smoothScroll = async (page, top, pause = 900) => {
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'smooth' }), top);
  await wait(page, pause);
};

// Warm the HTTP cache in the same context so the recorded page does not sit on a cold loading screen.
const warm = await context.newPage();
await warm.route('**/api/bmd-cap', (route) => route.continue());
await warm.goto(base + '/', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
await warm.waitForTimeout(4500);
await warm.close();

const page = await context.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(String(error).slice(0, 200)));

const sidebarLink = (name) => page.locator('aside.sidebar').getByRole('link', { name }).first();

log('open overview');
await page.goto(base + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page
  .locator('.weather-hero-main')
  .waitFor({ state: 'visible', timeout: 25000 })
  .catch(() => {});
await wait(page, 1600);
await wait(page, 3200);

log('scroll overview');
await smoothScroll(page, 560, 2600);
await smoothScroll(page, 1180, 2400);
await smoothScroll(page, 0, 900);

log('location picker → Rangpur');
await page.getByRole('button', { name: /এলাকা বদলান/ }).click();
const picker = page.getByRole('dialog', { name: 'এলাকা বেছে নিন' });
await picker.waitFor({ state: 'visible' });
await wait(page, 700);
const search = picker.getByLabel('জেলা বা উপজেলার নাম লিখুন');
await search.pressSequentially('Rangpur', { delay: 90 });
await wait(page, 900);
await picker
  .locator('#loc-results button.loc-item')
  .filter({ hasText: 'জেলা' })
  .filter({ hasText: 'রংপুর' })
  .first()
  .click();
await page
  .locator('.weather-hero-main')
  .waitFor({ state: 'visible', timeout: 20000 })
  .catch(() => {});
await wait(page, 2800);

log('alerts');
await sidebarLink('সতর্কতা').click();
await page.getByRole('heading', { level: 1 }).waitFor({ state: 'visible', timeout: 20000 });
await wait(page, 1500);
await page.getByRole('button', { name: /^সরকারি/ }).click();
await wait(page, 1500);
await page.locator('.chip-row').getByRole('button', { name: /^সব/ }).click();
await wait(page, 600);
await page.locator('.segmented').getByRole('button', { name: '২৪ ঘণ্টা' }).click();
await wait(page, 1200);
await page.locator('.segmented').getByRole('button', { name: 'সব' }).click();
await wait(page, 600);
await smoothScroll(page, 420, 1900);

log('map');
await sidebarLink('মানচিত্র').click();
await page.locator('.leaflet-container').waitFor({ state: 'visible', timeout: 20000 });
await wait(page, 2400);
await page.locator('label[for="layer-quakes"]').click();
await wait(page, 700);
await page.locator('label[for="layer-quakes"]').click();
await wait(page, 900);
await smoothScroll(page, 420, 1600);

log('weather');
await sidebarLink('আবহাওয়া').click();
await page.getByRole('heading', { level: 1 }).waitFor({ state: 'visible', timeout: 20000 });
await wait(page, 1400);
await smoothScroll(page, 430, 1300);
await page.getByRole('button', { name: /তালিকায় দেখুন/ }).click();
await wait(page, 1700);
await page.getByRole('button', { name: /চার্টে দেখুন/ }).click();
await wait(page, 900);
await smoothScroll(page, 980, 1700);

log('air quality');
await sidebarLink('বায়ুর গুণমান').click();
await page.getByRole('heading', { level: 1 }).waitFor({ state: 'visible', timeout: 20000 });
await wait(page, 1500);
await smoothScroll(page, 430, 1300);
await smoothScroll(page, 900, 1800);

log('flood');
await sidebarLink('বন্যা ও নদী').click();
await page.getByRole('heading', { level: 1 }).waitFor({ state: 'visible', timeout: 20000 });
await wait(page, 1100);
await smoothScroll(page, 380, 1500);
await smoothScroll(page, 820, 2200);

log('sources');
await sidebarLink('তথ্যসূত্র').click();
await page.getByRole('heading', { level: 1 }).waitFor({ state: 'visible', timeout: 20000 });
await wait(page, 1200);
await smoothScroll(page, 300, 2400);

log('settings → dark theme → overview');
await sidebarLink('সেটিংস').click();
await page.getByRole('heading', { level: 1 }).waitFor({ state: 'visible', timeout: 20000 });
await wait(page, 900);
await smoothScroll(page, 1230, 1200);
await page
  .getByRole('button', { name: /গাঢ় থিম/ })
  .first()
  .click();
await wait(page, 1300);
await smoothScroll(page, 0, 700);
await sidebarLink('সারসংক্ষেপ').click();
await page
  .locator('.weather-hero-main')
  .waitFor({ state: 'visible', timeout: 20000 })
  .catch(() => {});
await wait(page, 2700);
await smoothScroll(page, 520, 2000);
await smoothScroll(page, 0, 1000);

await page.close();
const video = page.video();
const webmPath = path.join(outDir, 'bangladesh-watcher-demo.webm');
if (video) {
  const tmpPath = await video.path();
  await context.close();
  fs.copyFileSync(tmpPath, webmPath);
} else {
  await context.close();
}
await browser.close();
const bytes = fs.existsSync(webmPath) ? fs.statSync(webmPath).size : 0;
console.log(
  JSON.stringify({
    ok: bytes > 0,
    webmPath,
    bytes,
    wallSeconds: ((Date.now() - started) / 1000).toFixed(1),
    errors,
  }),
);
