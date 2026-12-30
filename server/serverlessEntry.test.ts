import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import type { IncomingMessage, ServerResponse } from 'node:http';

/**
 * Regression test for the production FUNCTION_INVOCATION_FAILED incident.
 *
 * Vercel compiles api/bmd-cap.ts and its server/ imports to ESM files and runs
 * them on Node (package.json "type": "module"). Node's ESM loader requires
 * explicit file extensions, so an extensionless relative import such as
 * `../server/bmdCapHttp` crashes the function at module load with
 * ERR_MODULE_NOT_FOUND before any request handling runs.
 *
 * This test compiles the real module graph with TypeScript (preserving import
 * specifiers, like Vercel's build does) into a temp directory under the repo's
 * node_modules cache (so bare specifiers such as fast-xml-parser resolve) and
 * then imports and executes the compiled handler under Node ESM.
 */

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cacheRoot = path.join(repoRoot, 'node_modules', '.cache');
fs.mkdirSync(cacheRoot, { recursive: true });
const buildDir = fs.mkdtempSync(path.join(cacheRoot, 'bw-serverless-entry-'));
const compiledEntry = path.join(buildDir, 'api', 'bmd-cap.js');
const runtimeFiles = ['api/bmd-cap.ts', 'server/bmdCapHttp.ts', 'server/bmdCapCore.ts'];

type Handler = (req: IncomingMessage, res: ServerResponse) => Promise<void>;

let handler: Handler;
let loadError: unknown = null;

function emitCompiledEntry(): void {
  for (const relativeFile of runtimeFiles) {
    const source = fs.readFileSync(path.join(repoRoot, relativeFile), 'utf8');
    const result = ts.transpileModule(source, {
      fileName: relativeFile,
      reportDiagnostics: true,
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
        verbatimModuleSyntax: true,
        isolatedModules: true,
        sourceMap: false,
      },
    });
    const outFile = path.join(buildDir, relativeFile.replace(/\.ts$/, '.js'));
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, result.outputText, 'utf8');
  }
}

class FakeResponse {
  statusCode = 200;
  headers: Record<string, string | number | readonly string[]> = {};
  body = '';
  headersSent = false;

  setHeader(name: string, value: string | number | readonly string[]): this {
    this.headers[name.toLowerCase()] = value;
    return this;
  }

  getHeader(name: string): string | number | readonly string[] | undefined {
    return this.headers[name.toLowerCase()];
  }

  end(chunk?: string | Buffer): this {
    if (chunk !== undefined) this.body += chunk.toString();
    this.headersSent = true;
    return this;
  }

  json<T = Record<string, unknown>>(): T {
    return JSON.parse(this.body) as T;
  }
}

const RSS_URL = 'https://cap.bmd.gov.bd/api/cap/rss.xml';
const DETAIL_URL = 'https://cap.bmd.gov.bd/api/cap/entry-1.xml';

function rss(items: Array<{ guid: string; link: string }> = []): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
  <title>BMD CAP Alert Feed</title>
  <link>https://cap.bmd.gov.bd/bmd-cap-alerts/</link>
  <description>CAP alerts</description>
  <copyright>public domain</copyright>
  <lastBuildDate>Wed, 30 Dec 2026 12:00:00 +0000</lastBuildDate>
  ${items
    .map(
      (item) =>
        `<item><title>BMD CAP Alert</title><link>${item.link}</link><guid>${item.guid}</guid><pubDate>Wed, 30 Dec 2026 12:01:00 +0000</pubDate></item>`,
    )
    .join('')}
</channel></rss>`;
}

const DETAIL_XML = `<?xml version="1.0" encoding="UTF-8"?>
<alert xmlns="urn:oasis:names:tc:emergency:cap:1.2">
  <identifier>entry-1</identifier>
  <sender>swc@bmd.gov.bd</sender>
  <sent>2026-12-30T12:00:00Z</sent>
  <status>Actual</status>
  <msgType>Alert</msgType>
  <scope>Public</scope>
  <info>
    <language>en-us</language>
    <category>Met</category>
    <event>Cyclone Warning</event>
    <headline>Cyclone warning for the coast</headline>
    <description>English description.</description>
    <instruction>Move to shelter.</instruction>
    <severity>Severe</severity>
    <urgency>Immediate</urgency>
    <certainty>Likely</certainty>
    <effective>2026-12-30T11:55:00Z</effective>
    <expires>2026-12-30T18:00:00Z</expires>
    <area><areaDesc>Dhaka</areaDesc><polygon>23.0,89.0 23.0,89.2 23.2,89.2 23.2,89.0 23.0,89.0</polygon></area>
  </info>
  <info>
    <language>bn-bd</language>
    <category>Met</category>
    <event>ঘূর্ণিঝড় সতর্কতা</event>
    <headline>উপকূলে ঘূর্ণিঝড় সতর্কতা</headline>
    <description>বাংলা বিবরণ।</description>
    <instruction>নিরাপদ স্থানে যান।</instruction>
    <severity>Severe</severity>
    <urgency>Immediate</urgency>
    <certainty>Likely</certainty>
    <effective>2026-12-30T11:55:00Z</effective>
    <expires>2026-12-30T18:00:00Z</expires>
    <area><areaDesc>ঢাকা</areaDesc><polygon>23.0,89.0 23.0,89.2 23.2,89.2 23.2,89.0 23.0,89.0</polygon></area>
  </info>
</alert>`;

function stubFetch(handlerImpl: (url: string) => Promise<Response> | Response): string[] {
  const calls: string[] = [];
  vi.stubGlobal('fetch', async (input: string | URL | Request) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    calls.push(url);
    return handlerImpl(url);
  });
  return calls;
}

async function invoke(method: string = 'GET'): Promise<FakeResponse> {
  const res = new FakeResponse();
  await handler({ method } as unknown as IncomingMessage, res as unknown as ServerResponse);
  return res;
}

beforeAll(async () => {
  try {
    emitCompiledEntry();
    const module = (await import(pathToFileURL(compiledEntry).href)) as { default?: Handler };
    if (typeof module.default !== 'function')
      throw new Error('Compiled serverless entry has no default handler export');
    handler = module.default;
  } catch (error) {
    loadError = error;
  }
});

afterEach(() => {
  vi.unstubAllGlobals();
});

afterAll(() => {
  fs.rmSync(buildDir, { recursive: true, force: true });
});

describe('compiled serverless entry (Vercel runtime regression)', () => {
  it('loads under Node ESM and handles an empty upstream feed with 200 + contract JSON', async () => {
    expect(loadError, `compiled entry failed to load: ${String(loadError)}`).toBeNull();
    const calls = stubFetch(
      () => new Response(rss(), { status: 200, headers: { 'content-type': 'application/xml' } }),
    );
    const res = await invoke('GET');
    expect(calls).toEqual([RSS_URL]);
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toContain('application/json');
    expect(res.headers['cache-control']).toContain('s-maxage=300');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    const body = res.json<{
      fetchedAt: string;
      sourceUpdatedAt: string | null;
      feedItemCount: number;
      alerts: unknown[];
      warnings: string[];
      error?: unknown;
    }>();
    expect(body.error).toBeUndefined();
    expect(Number.isFinite(Date.parse(body.fetchedAt))).toBe(true);
    expect(body.sourceUpdatedAt).toBe('2026-12-30T12:00:00.000Z');
    expect(body.feedItemCount).toBe(0);
    expect(body.alerts).toEqual([]);
    expect(body.warnings).toContain('empty_cap_feed');
  });

  it('fetches a CAP detail through the compiled graph, keeps bilingual info and GeoJSON ring order', async () => {
    expect(loadError, `compiled entry failed to load: ${String(loadError)}`).toBeNull();
    stubFetch((url) => {
      if (url === RSS_URL) {
        return new Response(rss([{ guid: 'entry-1', link: DETAIL_URL }]), { status: 200 });
      }
      if (url === DETAIL_URL) return new Response(DETAIL_XML, { status: 200 });
      return new Response('not found', { status: 404 });
    });
    const res = await invoke('GET');
    expect(res.statusCode).toBe(200);
    const body = res.json<{
      alerts: Array<{
        id: string;
        primaryInfoLanguage: string | null;
        detailStatus: string;
        infos: Array<{ language: string; areas: Array<{ polygons: Array<{ coordinates: number[][] }> }> }>;
      }>;
    }>();
    expect(body.alerts).toHaveLength(1);
    const alert = body.alerts[0]!;
    expect(alert.id).toBe('entry-1');
    expect(alert.detailStatus).toBe('complete');
    expect(alert.primaryInfoLanguage).toBe('bn-bd');
    expect(alert.infos.map((info) => info.language)).toEqual(['en-us', 'bn-bd']);
    expect(alert.infos[1]!.areas[0]!.polygons[0]!.coordinates[0]).toEqual([89, 23]);
  });

  it.each([
    ['malformed RSS XML', () => new Response('<rss><channel>', { status: 200 }), 'cap_upstream_invalid'],
    [
      'upstream HTTP 503',
      () => new Response('service unavailable', { status: 503 }),
      'cap_upstream_unavailable',
    ],
    [
      'upstream timeout/network rejection',
      () => Promise.reject(Object.assign(new Error('timed out'), { name: 'TimeoutError' })),
      'cap_upstream_unavailable',
    ],
  ])(
    'maps %s to a safe 502 error envelope (never a 200 or alert payload)',
    async (_label, makeResponse, expectedCode) => {
      expect(loadError, `compiled entry failed to load: ${String(loadError)}`).toBeNull();
      stubFetch(() => makeResponse());
      const res = await invoke('GET');
      expect(res.statusCode).toBe(502);
      expect(res.headers['cache-control']).toBe('no-store');
      expect(res.headers['content-type']).toContain('application/json');
      const body = res.json<{ error?: { code?: string; message?: string }; alerts?: unknown }>();
      expect(body.error?.code).toBe(expectedCode);
      expect(body.alerts).toBeUndefined();
      // No stack traces or internal diagnostics leak into the public envelope.
      expect(res.body).not.toMatch(/ERR_MODULE_NOT_FOUND|Cannot find module|stack|\/var\/task/i);
    },
  );

  it('rejects non-GET methods with 405 and does not call upstream', async () => {
    expect(loadError, `compiled entry failed to load: ${String(loadError)}`).toBeNull();
    const calls = stubFetch(() => new Response(rss(), { status: 200 }));
    const res = await invoke('POST');
    expect(calls).toEqual([]);
    expect(res.statusCode).toBe(405);
    expect(res.headers.allow).toBe('GET');
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.json<{ error?: { code?: string } }>().error?.code).toBe('method_not_allowed');
  });
});
