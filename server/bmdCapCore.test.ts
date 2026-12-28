import { describe, expect, it } from 'vitest';
import { CapUpstreamError, CAP_LIMITS, fetchBmdCap, parseCapXml } from './bmdCapCore';

const RSS_URL = 'https://cap.bmd.gov.bd/api/cap/rss.xml';

function capXml(options: {
  identifier?: string;
  status?: string;
  msgType?: string;
  scope?: string;
  sent?: string;
  references?: string;
  infos?: Array<{
    language: string;
    event?: string;
    headline?: string;
    description?: string;
    instruction?: string;
    severity?: string;
    urgency?: string;
    certainty?: string;
    effective?: string;
    expires?: string;
    polygons?: string[];
    areaDesc?: string;
    includeArea?: boolean;
  }>;
}): string {
  const infos = options.infos ?? [
    {
      language: 'en-us',
      event: 'Cyclone Warning',
      headline: 'Cyclone warning for the coast',
      description: 'English description.',
      instruction: 'Move to shelter.',
      polygons: ['23.0,89.0 23.0,89.2 23.2,89.2 23.2,89.0 23.0,89.0'],
    },
    {
      language: 'bn-bd',
      event: 'ঘূর্ণিঝড় সতর্কতা',
      headline: 'উপকূলে ঘূর্ণিঝড় সতর্কতা',
      description: 'বাংলা বিবরণ।',
      instruction: 'নিরাপদ স্থানে যান।',
      polygons: [
        '23.0,89.0 23.0,89.2 23.2,89.2 23.2,89.0 23.0,89.0',
        '22.0,90.0 22.0,90.2 22.2,90.2 22.2,90.0 22.0,90.0',
      ],
    },
  ];
  const infoXml = infos
    .map(
      (info) => `
    <info>
      <language>${info.language}</language>
      <category>Met</category>
      <event>${info.event ?? ''}</event>
      <headline>${info.headline ?? ''}</headline>
      <description>${info.description ?? ''}</description>
      <instruction>${info.instruction ?? ''}</instruction>
      <severity>${info.severity ?? 'severe'}</severity>
      <urgency>${info.urgency ?? 'immediate'}</urgency>
      <certainty>${info.certainty ?? 'likely'}</certainty>
      <effective>${info.effective ?? '2026-12-25T07:55:00Z'}</effective>
      <expires>${info.expires ?? '2026-12-25T14:00:00Z'}</expires>
      <web>https://cap.bmd.gov.bd/bmd-cap-alerts/</web>
      ${
        info.includeArea === false
          ? ''
          : `<area><areaDesc>${info.areaDesc ?? 'ঢাকা'}</areaDesc>${(
              info.polygons ?? ['23.0,89.0 23.0,89.2 23.2,89.2 23.2,89.0 23.0,89.0']
            )
              .map((polygon) => `<polygon>${polygon}</polygon>`)
              .join('')}</area>`
      }
    </info>`,
    )
    .join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<alert xmlns="urn:oasis:names:tc:emergency:cap:1.2">
  <identifier>${options.identifier ?? 'cap-test-001'}</identifier>
  <sender>swc@bmd.gov.bd</sender>
  <sent>${options.sent ?? '2026-12-25T07:50:00Z'}</sent>
  <status>${options.status ?? 'Actual'}</status>
  <msgType>${options.msgType ?? 'Alert'}</msgType>
  <scope>${options.scope ?? 'Public'}</scope>
  ${options.references ? `<references>${options.references}</references>` : ''}
  ${infoXml}
</alert>`;
}

function rssXml(
  items: Array<{ guid: string; link: string; title?: string; pubDate?: string }>,
  options: { lastBuildDate?: string | null; title?: string } = {},
): string {
  const lastBuild =
    options.lastBuildDate === undefined
      ? '<lastBuildDate>Fri, 25 Dec 2026 08:00:00 +0000</lastBuildDate>'
      : options.lastBuildDate === null
        ? ''
        : `<lastBuildDate>${options.lastBuildDate}</lastBuildDate>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
  <title>${options.title ?? 'BMD CAP Alert Feed'}</title>
  <link>https://cap.bmd.gov.bd/bmd-cap-alerts/</link>
  <description>CAP alerts</description>
  <copyright>public domain</copyright>
  ${lastBuild}
  ${items
    .map(
      (item) => `<item>
    <title>${item.title ?? 'BMD CAP Alert'}</title>
    <link>${item.link}</link>
    <guid>${item.guid}</guid>
    <pubDate>${item.pubDate ?? 'Fri, 25 Dec 2026 07:51:00 +0000'}</pubDate>
    <description><![CDATA[Alert summary]]></description>
  </item>`,
    )
    .join('\n')}
</channel></rss>`;
}

function xmlResponse(body: string, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(body, { status, headers: { 'content-type': 'application/xml', ...headers } });
}

const NOW = () => new Date('2026-12-25T08:00:00.000Z');

describe('BMD CAP proxy core (fetchBmdCap)', () => {
  it('fetches RSS + CAP XML, keeps bilingual info blocks, and normalizes the contract', async () => {
    const link = 'https://cap.bmd.gov.bd/api/cap/11111111-1111-4111-8111-111111111111.xml';
    const responses = new Map<string, Response>([
      [RSS_URL, xmlResponse(rssXml([{ guid: 'cap-test-001', link }]))],
      [link, xmlResponse(capXml({ identifier: 'cap-test-001' }))],
    ]);
    const fetchImpl: typeof fetch = async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      const response = responses.get(url);
      if (!response) throw new Error(`Unexpected fetch ${url}`);
      return response.clone();
    };
    const result = await fetchBmdCap({ fetchImpl, now: NOW });
    expect(result.fetchedAt).toBe('2026-12-25T08:00:00.000Z');
    expect(result.sourceUpdatedAt).toBe('2026-12-25T08:00:00.000Z');
    expect(result.feedItemCount).toBe(1);
    expect(result.feedTitle).toBe('BMD CAP Alert Feed');
    expect(result.copyright).toBe('public domain');
    expect(result.warnings).toEqual([]);
    expect(result.alerts).toHaveLength(1);
    const alert = result.alerts[0]!;
    expect(alert.id).toBe('cap-test-001');
    expect(alert.status).toBe('actual');
    expect(alert.messageType).toBe('alert');
    expect(alert.scope).toBe('public');
    expect(alert.detailStatus).toBe('complete');
    expect(alert.primaryInfoLanguage).toBe('bn-bd');
    expect(alert.sentAt).toBe('2026-12-25T07:50:00.000Z');
    expect(alert.infos.map((info) => info.language)).toEqual(['en-us', 'bn-bd']);
    const bangla = alert.infos.find((info) => info.language === 'bn-bd')!;
    expect(bangla.event).toBe('ঘূর্ণিঝড় সতর্কতা');
    expect(bangla.effectiveAt).toBe('2026-12-25T07:55:00.000Z');
    expect(bangla.expiresAt).toBe('2026-12-25T14:00:00.000Z');
    // Coordinates are converted from CAP "lat,lon" pairs to GeoJSON [lon, lat] rings.
    expect(bangla.areas[0]!.polygons[0]!.coordinates[0]).toEqual([89, 23]);
    expect(bangla.areas[0]!.polygons).toHaveLength(2);
    expect(alert.webUrl).toBe('https://cap.bmd.gov.bd/bmd-cap-alerts/');
    expect(alert.capUrl).toBe(link);
  });

  it('marks a malformed detail XML as partial with a warning while keeping other items complete', async () => {
    const goodLink = 'https://cap.bmd.gov.bd/api/cap/good.xml';
    const badLink = 'https://cap.bmd.gov.bd/api/cap/bad.xml';
    const responses = new Map<string, Response>([
      [
        RSS_URL,
        xmlResponse(
          rssXml([
            { guid: 'good', link: goodLink },
            { guid: 'bad', link: badLink },
          ]),
        ),
      ],
      [goodLink, xmlResponse(capXml({ identifier: 'good' }))],
      [badLink, xmlResponse('<html><body>Service unavailable</body></html>', 500)],
    ]);
    const fetchImpl: typeof fetch = async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      const response = responses.get(url);
      if (!response) throw new Error(`Unexpected fetch ${url}`);
      return response.clone();
    };
    const result = await fetchBmdCap({ fetchImpl, now: NOW });
    expect(result.alerts).toHaveLength(2);
    const good = result.alerts.find((alert) => alert.id === 'good')!;
    const bad = result.alerts.find((alert) => alert.id === 'bad')!;
    expect(good.detailStatus).toBe('complete');
    expect(bad.detailStatus).toBe('partial');
    expect(bad.infos).toEqual([]);
    expect(bad.status).toBe('unknown');
    expect(bad.messageType).toBe('unknown');
    expect(bad.webUrl).toBe('https://cap.bmd.gov.bd/bmd-cap-alerts/');
    expect(result.warnings).toContain('cap_upstream_unavailable');
  });

  it('treats non-CAP XML (HTML error page returned as 200) as partial, without throwing', () => {
    const shared = { polygonsInAlert: 0, totalCoordinates: 0, truncated: false };
    const result = parseCapXml(
      '<!doctype html><html><body>not a CAP message</body></html>',
      {
        title: 'Item',
        link: 'https://cap.bmd.gov.bd/api/cap/x.xml',
        description: null,
        pubDate: null,
        guid: 'guid-1',
      },
      0,
      shared,
    );
    expect(result.alert.detailStatus).toBe('partial');
    expect(result.alert.infos).toEqual([]);
    expect(result.alert.webUrl).toBe('https://cap.bmd.gov.bd/bmd-cap-alerts/');
    expect(result.warnings).toContain('cap_detail_missing_alert');
  });

  it('refuses non-allowlisted item links without fetching them', async () => {
    const fetched: string[] = [];
    const responses = new Map<string, Response>([
      [
        RSS_URL,
        xmlResponse(
          rssXml([
            { guid: 'evil', link: 'https://evil.example/cap.xml' },
            { guid: 'http', link: 'http://cap.bmd.gov.bd/api/cap/x.xml' },
          ]),
        ),
      ],
    ]);
    const fetchImpl: typeof fetch = async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      fetched.push(url);
      const response = responses.get(url);
      if (!response) throw new Error(`Unexpected fetch ${url}`);
      return response.clone();
    };
    const result = await fetchBmdCap({ fetchImpl, now: NOW });
    expect(fetched).toEqual([RSS_URL]);
    expect(result.alerts).toHaveLength(2);
    for (const alert of result.alerts) {
      expect(alert.detailStatus).toBe('partial');
      expect(alert.capUrl).toBe('https://cap.bmd.gov.bd/bmd-cap-alerts/');
    }
    expect(result.warnings).toContain('cap_item_link_not_allowed');
  });

  it('throws cap_upstream_invalid for invalid RSS and cap_upstream_unavailable for non-200', async () => {
    const invalidFetch: typeof fetch = async () => xmlResponse('<rss><channel>');
    await expect(fetchBmdCap({ fetchImpl: invalidFetch, now: NOW })).rejects.toMatchObject({
      code: 'cap_upstream_invalid',
    });
    const failingFetch: typeof fetch = async () => xmlResponse('down', 503);
    await expect(fetchBmdCap({ fetchImpl: failingFetch, now: NOW })).rejects.toBeInstanceOf(CapUpstreamError);
    await expect(fetchBmdCap({ fetchImpl: failingFetch, now: NOW })).rejects.toMatchObject({
      code: 'cap_upstream_unavailable',
    });
  });

  it('rejects oversized responses based on content-length or body size', async () => {
    const declaredFetch: typeof fetch = async () =>
      xmlResponse(rssXml([{ guid: 'a', link: 'https://cap.bmd.gov.bd/api/cap/a.xml' }]), 200, {
        'content-length': String(CAP_LIMITS.rssMaxBytes + 1),
      });
    await expect(fetchBmdCap({ fetchImpl: declaredFetch, now: NOW })).rejects.toMatchObject({
      code: 'cap_upstream_invalid',
    });
    const hugeFetch: typeof fetch = async () => xmlResponse('x'.repeat(CAP_LIMITS.rssMaxBytes + 10));
    await expect(fetchBmdCap({ fetchImpl: hugeFetch, now: NOW })).rejects.toMatchObject({
      code: 'cap_upstream_invalid',
    });
  });

  it('tolerates missing/invalid lastBuildDate and empty feeds with warnings', async () => {
    const fetchImpl: typeof fetch = async () => xmlResponse(rssXml([], { lastBuildDate: null }));
    const missing = await fetchBmdCap({ fetchImpl, now: NOW });
    expect(missing.sourceUpdatedAt).toBeNull();
    expect(missing.feedItemCount).toBe(0);
    expect(missing.warnings).toEqual(
      expect.arrayContaining(['cap_last_build_date_invalid', 'empty_cap_feed']),
    );

    const invalidFetch: typeof fetch = async () => xmlResponse(rssXml([], { lastBuildDate: 'not-a-date' }));
    const invalid = await fetchBmdCap({ fetchImpl: invalidFetch, now: NOW });
    expect(invalid.sourceUpdatedAt).toBeNull();
    expect(invalid.warnings).toContain('cap_last_build_date_invalid');
  });

  it('caps RSS items at five and keeps item order', async () => {
    const items = Array.from({ length: 7 }, (_, index) => ({
      guid: `guid-${index}`,
      link: `https://cap.bmd.gov.bd/api/cap/${index}.xml`,
    }));
    const responses = new Map<string, Response>([[RSS_URL, xmlResponse(rssXml(items))]]);
    for (const item of items) responses.set(item.link, xmlResponse(capXml({ identifier: item.guid })));
    const fetchImpl: typeof fetch = async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      return (responses.get(url) ?? xmlResponse('', 404)).clone();
    };
    const result = await fetchBmdCap({ fetchImpl, now: NOW });
    expect(result.feedItemCount).toBe(5);
    expect(result.alerts.map((alert) => alert.id)).toEqual([
      'guid-0',
      'guid-1',
      'guid-2',
      'guid-3',
      'guid-4',
    ]);
  });
});

describe('CAP XML parsing details', () => {
  const rssItem = {
    title: 'CAP item',
    link: 'https://cap.bmd.gov.bd/api/cap/item.xml',
    description: null,
    pubDate: 'Fri, 25 Dec 2026 07:51:00 +0000',
    guid: 'rss-guid',
  };

  it('parses references, bilingual blocks, and chooses Bangla primary when complete', () => {
    const shared = { polygonsInAlert: 0, totalCoordinates: 0, truncated: false };
    const xml = capXml({
      identifier: 'cap-update-001',
      msgType: 'Update',
      references:
        'swc@bmd.gov.bd,cap-old-1,2026-12-24T08:00:00Z swc@bmd.gov.bd,cap-old-2,2026-12-24T09:00:00Z',
      infos: [
        {
          language: 'bn-bd',
          event: 'ঘূর্ণিঝড় সতর্কতা',
          headline: 'বাংলা শিরোনাম',
          description: 'বাংলা বিবরণ',
          instruction: 'নির্দেশনা',
          polygons: [
            '23.0,89.0 23.0,89.2 23.2,89.2 23.2,89.0 23.0,89.0',
            '22.0,90.0 22.0,90.2 22.2,90.2 22.2,90.0 22.0,90.0',
          ],
        },
        {
          language: 'en-us',
          event: 'Cyclone Warning',
          headline: 'English headline',
          description: 'English description',
          instruction: 'English instruction',
          polygons: ['23.0,89.0 23.0,89.2 23.2,89.2 23.2,89.0 23.0,89.0'],
        },
      ],
    });
    const { alert, warnings } = parseCapXml(xml, rssItem, 0, shared);
    expect(alert.messageType).toBe('update');
    expect(alert.detailStatus).toBe('complete');
    expect(alert.primaryInfoLanguage).toBe('bn-bd');
    expect(alert.infos.map((info) => info.language)).toEqual(['bn-bd', 'en-us']);
    expect(alert.references).toEqual([
      { sender: 'swc@bmd.gov.bd', identifier: 'cap-old-1', sentAt: '2026-12-24T08:00:00.000Z' },
      { sender: 'swc@bmd.gov.bd', identifier: 'cap-old-2', sentAt: '2026-12-24T09:00:00.000Z' },
    ]);
    expect(alert.infos[0]!.areas[0]!.polygons).toHaveLength(2);
    expect(alert.infos[1]!.areas[0]!.polygons).toHaveLength(1);
    expect(shared.totalCoordinates).toBeGreaterThan(0);
    expect(warnings).toEqual([]);
    // RSS metadata is preserved for provenance.
    expect(alert.rssPublishedAt).toBe('2026-12-25T07:51:00.000Z');
    expect(alert.feedTitle).toBe('CAP item');
  });

  it('falls back to English when the Bangla block is incomplete, with a warning', () => {
    const shared = { polygonsInAlert: 0, totalCoordinates: 0, truncated: false };
    const xml = capXml({
      infos: [
        { language: 'bn-bd', event: '', headline: '', description: '' },
        {
          language: 'en-us',
          event: 'Heavy Rain',
          headline: 'Heavy rain warning',
          description: 'Rain expected.',
        },
      ],
    });
    const { alert, warnings } = parseCapXml(xml, rssItem, 0, shared);
    expect(alert.primaryInfoLanguage).toBe('en-us');
    expect(alert.detailStatus).toBe('complete');
    expect(warnings).toContain('cap_bangla_info_incomplete');
  });

  it('marks an alert with no usable info block as partial and warns', () => {
    const shared = { polygonsInAlert: 0, totalCoordinates: 0, truncated: false };
    const xml = capXml({
      infos: [{ language: 'bn-bd', event: '', headline: '', description: '', includeArea: false }],
    });
    const { alert, warnings } = parseCapXml(xml, rssItem, 0, shared);
    expect(alert.detailStatus).toBe('partial');
    expect(alert.primaryInfoLanguage).toBeNull();
    expect(warnings).toEqual(expect.arrayContaining(['cap_info_missing_event', 'cap_detail_incomplete']));
  });

  it('rejects out-of-Bangladesh polygon coordinates and non-closed rings safely', () => {
    const shared = { polygonsInAlert: 0, totalCoordinates: 0, truncated: false };
    const xml = capXml({
      infos: [
        {
          language: 'bn-bd',
          event: 'ঘূর্ণিঝড়',
          headline: 'শিরোনাম',
          description: 'বিবরণ',
          polygons: ['51.5,-0.1 51.5,-0.2 51.6,-0.2 51.5,-0.1', '23.0,89.0 23.0,89.2 23.2,89.2 23.2,89.0'],
        },
      ],
    });
    const { alert } = parseCapXml(xml, rssItem, 0, shared);
    const polygons = alert.infos[0]!.areas[0]!.polygons;
    expect(polygons).toHaveLength(1);
    expect(polygons[0]!.coordinates[0]).toEqual(
      polygons[0]!.coordinates[polygons[0]!.coordinates.length - 1],
    );
  });

  it('strips control characters and neutralizes disallowed URLs', () => {
    const shared = { polygonsInAlert: 0, totalCoordinates: 0, truncated: false };
    const xml = capXml({
      identifier: 'cap-urls',
      infos: [
        {
          language: 'bn-bd',
          event: 'ঘূর্ণিঝড়',
          headline: 'শিরোনাম\u0000',
          description: 'বিবরণ',
          polygons: ['23.0,89.0 23.0,89.2 23.2,89.2 23.2,89.0 23.0,89.0'],
        },
      ],
    });
    const { alert } = parseCapXml(
      xml.replace('https://cap.bmd.gov.bd/bmd-cap-alerts/', 'javascript:alert(1)'),
      { ...rssItem, link: 'https://evil.example/x.xml' },
      0,
      shared,
    );
    expect(alert.webUrl).toBe('https://cap.bmd.gov.bd/bmd-cap-alerts/');
    expect(alert.capUrl).toBe('https://cap.bmd.gov.bd/bmd-cap-alerts/');
    expect(alert.infos[0]!.headline).not.toContain('\u0000');
  });
});
