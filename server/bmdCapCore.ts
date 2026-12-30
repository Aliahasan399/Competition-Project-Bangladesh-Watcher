import { XMLParser } from 'fast-xml-parser';
// Type-only import: erased at compile time so the serverless function has no
// runtime dependency on files outside api/ and server/.
import type {
  BmdCapResponse,
  CapAlert,
  CapArea,
  CapCertainty,
  CapInfoText,
  CapMessageType,
  CapPolygon,
  CapReference,
  CapScope,
  CapSeverity,
  CapStatus,
  CapUrgency,
} from '../src/types/cap.js';

/** Must match the public landing URL in src/types/cap.ts (webUrl/capUrl fallback). */
const BMD_CAP_LANDING_URL = 'https://cap.bmd.gov.bd/bmd-cap-alerts/';

export const CAP_LIMITS = {
  rssMaxBytes: 200_000,
  xmlMaxBytes: 600_000,
  maxItems: 5,
  maxPolygonsPerAlert: 700,
  maxCoordinatesPerResponse: 60_000,
  maxReferences: 50,
  maxString: 4000,
  instructionMax: 2000,
  areaDescriptionMax: 200,
  timeframeMs: 6000,
  maxFunctionMs: 12_000,
} as const;

export class CapUpstreamError extends Error {
  readonly code: 'cap_upstream_unavailable' | 'cap_upstream_invalid';
  constructor(code: 'cap_upstream_unavailable' | 'cap_upstream_invalid', message: string) {
    super(message);
    this.name = 'CapUpstreamError';
    this.code = code;
  }
}

export interface BmdCapFetchOptions {
  fetchImpl?: typeof fetch;
  now?: () => Date;
  timeoutMs?: number;
}

const xmlParser = new XMLParser({
  ignoreAttributes: true,
  parseTagValue: false,
  trimValues: true,
  processEntities: true,
  removeNSPrefix: true,
});

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value as Record<string, unknown>;
  return null;
}

function toArray(value: unknown): unknown[] {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function scalarText(value: unknown): string | null {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return value.length > 0 ? scalarText(value[0]) : null;
  return null;
}

function cleanText(value: unknown, max: number, keepNewlines = false): string | null {
  const raw = scalarText(value);
  if (raw === null) return null;
  let text = raw.replace(/\r\n?/g, '\n');
  // Strip C0 control characters except newlines when multi-line text is allowed.
  /* eslint-disable no-control-regex */
  text = keepNewlines
    ? text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    : text.replace(/[\u0000-\u001f\u007f]/g, ' ');
  /* eslint-enable no-control-regex */
  text = keepNewlines
    ? text
        .split('\n')
        .map((line) => line.replace(/[ \t]+/g, ' ').trim())
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
    : text.replace(/\s+/g, ' ').trim();
  if (!text) return null;
  return text.length > max ? text.slice(0, max) : text;
}

function isoOrNull(value: unknown): string | null {
  const text = scalarText(value);
  if (!text) return null;
  const ms = Date.parse(text.trim());
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

function normalizeEnum<T extends string>(value: unknown, allowed: readonly T[]): T | 'unknown' {
  const text = scalarText(value)?.trim().toLowerCase();
  if (text && (allowed as readonly string[]).includes(text)) return text as T;
  return 'unknown';
}

const SEVERITIES = ['minor', 'moderate', 'severe', 'extreme'] as const;
const URGENCIES = ['immediate', 'expected', 'future', 'past'] as const;
const CERTAINTIES = ['observed', 'likely', 'possible', 'unlikely'] as const;
const MESSAGE_TYPES = ['alert', 'update', 'cancel', 'ack', 'error'] as const;
const STATUSES = ['actual', 'exercise', 'system', 'test', 'draft'] as const;
const SCOPES = ['public', 'restricted', 'private'] as const;

function allowedCapUrl(value: unknown): string {
  const text = scalarText(value)?.trim();
  if (!text) return BMD_CAP_LANDING_URL;
  try {
    const url = new URL(text);
    if (
      url.protocol === 'https:' &&
      url.hostname === 'cap.bmd.gov.bd' &&
      url.pathname.startsWith('/api/cap/') &&
      url.pathname.toLowerCase().endsWith('.xml')
    ) {
      return url.toString();
    }
  } catch {
    // fall through
  }
  return BMD_CAP_LANDING_URL;
}

function allowedWebUrl(value: unknown): string {
  const text = scalarText(value)?.trim();
  if (!text) return BMD_CAP_LANDING_URL;
  try {
    const url = new URL(text);
    if (url.protocol === 'https:' && url.hostname === 'cap.bmd.gov.bd') return url.toString();
  } catch {
    // fall through
  }
  return BMD_CAP_LANDING_URL;
}

function parseReferences(raw: unknown): CapReference[] {
  const text = scalarText(raw);
  if (!text) return [];
  const refs: CapReference[] = [];
  for (const match of text.matchAll(/([^,\s]+),([^,\s]+),([^\s]+)/g)) {
    if (refs.length >= CAP_LIMITS.maxReferences) break;
    const sender = cleanText(match[1], 120);
    const identifier = cleanText(match[2], 160);
    const sentAt = isoOrNull(match[3]);
    if (sender && identifier) refs.push({ sender, identifier, sentAt });
  }
  return refs;
}

interface PolygonBudget {
  polygonsInAlert: number;
  totalCoordinates: number;
  truncated: boolean;
}

function parsePolygon(raw: unknown, budget: PolygonBudget): CapPolygon | null {
  const text = scalarText(raw);
  if (!text) return null;
  if (budget.polygonsInAlert >= CAP_LIMITS.maxPolygonsPerAlert) {
    budget.truncated = true;
    return null;
  }
  const ring: Array<[number, number]> = [];
  for (const pair of text.trim().split(/\s+/)) {
    const [latText, lonText] = pair.split(',');
    if (!latText || !lonText) return null;
    const lat = Number(latText);
    const lon = Number(lonText);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    if (lat < 10 || lat > 30 || lon < 85 || lon > 97) return null;
    ring.push([Number(lon.toFixed(6)), Number(lat.toFixed(6))]);
  }
  if (ring.length < 4) return null;
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (!first || !last) return null;
  if (first[0] !== last[0] || first[1] !== last[1]) ring.push([first[0], first[1]]);
  if (budget.totalCoordinates + ring.length > CAP_LIMITS.maxCoordinatesPerResponse) {
    budget.truncated = true;
    return null;
  }
  budget.polygonsInAlert += 1;
  budget.totalCoordinates += ring.length;
  return { coordinates: ring };
}

function parseAreas(rawArea: unknown, budget: PolygonBudget): CapArea[] {
  const areas: CapArea[] = [];
  for (const item of toArray(rawArea)) {
    const area = asRecord(item);
    if (!area) continue;
    const description = cleanText(area.areaDesc, CAP_LIMITS.areaDescriptionMax) ?? 'এলাকার নাম নেই';
    const polygons = toArray(area.polygon)
      .map((polygon) => parsePolygon(polygon, budget))
      .filter((polygon): polygon is CapPolygon => polygon !== null);
    if (description || polygons.length > 0) areas.push({ description, polygons });
  }
  return areas;
}

function parseInfo(rawInfo: unknown, budget: PolygonBudget): CapInfoText {
  const info = asRecord(rawInfo) ?? {};
  const language = cleanText(info.language, 20) ?? 'und';
  return {
    language: language.toLowerCase(),
    event: cleanText(info.event, 120) ?? '',
    category: cleanText(info.category, 80),
    headline: cleanText(info.headline, 500),
    description: cleanText(info.description, CAP_LIMITS.maxString, true),
    instruction: cleanText(info.instruction, CAP_LIMITS.instructionMax, true),
    severity: normalizeEnum<CapSeverity>(info.severity, SEVERITIES),
    urgency: normalizeEnum<CapUrgency>(info.urgency, URGENCIES),
    certainty: normalizeEnum<CapCertainty>(info.certainty, CERTAINTIES),
    effectiveAt: isoOrNull(info.effective),
    onsetAt: isoOrNull(info.onset),
    expiresAt: isoOrNull(info.expires),
    areas: parseAreas(info.area, budget),
  };
}

function isCompleteInfo(info: CapInfoText): boolean {
  return info.event.trim().length > 0 && Boolean(info.headline || info.description);
}

function choosePrimaryInfo(infos: CapInfoText[]): { language: string | null; warning?: string } {
  const bangla = infos.find(
    (info) =>
      /^bn/i.test(info.language) && info.event.length > 0 && Boolean(info.headline || info.description),
  );
  if (bangla) return { language: bangla.language };
  const english = infos.find(
    (info) =>
      /^en/i.test(info.language) && info.event.length > 0 && Boolean(info.headline || info.description),
  );
  if (english) return { language: english.language, warning: 'cap_bangla_info_incomplete' };
  const fallback = infos.find((info) => info.event.length > 0);
  if (fallback) return { language: fallback.language, warning: 'cap_primary_info_fallback' };
  return { language: null, warning: 'cap_info_missing_event' };
}

interface RssItem {
  title: string | null;
  link: string | null;
  description: string | null;
  pubDate: string | null;
  guid: string | null;
}

function parseRss(xml: string): {
  channelTitle: string | null;
  copyright: string | null;
  lastBuildDate: string | null;
  items: RssItem[];
} {
  let doc: unknown;
  try {
    doc = xmlParser.parse(xml);
  } catch {
    throw new CapUpstreamError('cap_upstream_invalid', 'RSS feed is not valid XML');
  }
  const root = asRecord(asRecord(doc)?.rss);
  const channel = asRecord(root?.channel);
  if (!channel) throw new CapUpstreamError('cap_upstream_invalid', 'RSS channel missing');
  const items = toArray(channel.item)
    .slice(0, CAP_LIMITS.maxItems)
    .map((entry) => {
      const item = asRecord(entry) ?? {};
      return {
        title: cleanText(item.title, 500),
        link: cleanText(item.link, 500),
        description: cleanText(item.description, 1000, true),
        pubDate: cleanText(item.pubDate, 80),
        guid: cleanText(item.guid, 160),
      };
    });
  return {
    channelTitle: cleanText(channel.title, 200),
    copyright: cleanText(channel.copyright, 120),
    lastBuildDate: cleanText(channel.lastBuildDate, 80),
    items,
  };
}

function partialAlertFromRss(item: RssItem, index: number): CapAlert {
  const pubMs = item.pubDate ? Date.parse(item.pubDate) : Number.NaN;
  return {
    id: item.guid || `rss-partial-${index + 1}`,
    source: 'bmd-cap',
    feedTitle: item.title,
    rssPublishedAt: Number.isFinite(pubMs) ? new Date(pubMs).toISOString() : null,
    status: 'unknown',
    messageType: 'unknown',
    scope: 'unknown',
    references: [],
    sentAt: null,
    infos: [],
    primaryInfoLanguage: null,
    webUrl: BMD_CAP_LANDING_URL,
    capUrl: allowedCapUrl(item.link),
    detailStatus: 'partial',
  };
}

export function parseCapXml(
  xml: string,
  rssItem: RssItem,
  index: number,
  sharedBudget: PolygonBudget,
): { alert: CapAlert; warnings: string[] } {
  const warnings: string[] = [];
  let doc: unknown;
  try {
    doc = xmlParser.parse(xml);
  } catch {
    return { alert: partialAlertFromRss(rssItem, index), warnings: ['cap_detail_invalid_xml'] };
  }
  const alert = asRecord(asRecord(doc)?.alert);
  if (!alert) return { alert: partialAlertFromRss(rssItem, index), warnings: ['cap_detail_missing_alert'] };

  const identifier = cleanText(alert.identifier, 160) ?? rssItem.guid ?? `rss-${index + 1}`;
  const rawInfos = toArray(alert.info);
  const budget: PolygonBudget = {
    polygonsInAlert: 0,
    totalCoordinates: sharedBudget.totalCoordinates,
    truncated: false,
  };
  const infos = rawInfos
    .map((info) => parseInfo(info, budget))
    .filter((info) => info.event || info.headline || info.description || info.areas.length > 0);
  sharedBudget.totalCoordinates = budget.totalCoordinates;
  if (budget.truncated) warnings.push('cap_polygon_limit_applied');
  const { language: primaryInfoLanguage, warning: primaryWarning } = choosePrimaryInfo(infos);
  if (primaryWarning) warnings.push(primaryWarning);
  const status = normalizeEnum<CapStatus>(alert.status, STATUSES);
  const messageType = normalizeEnum<CapMessageType>(alert.msgType, MESSAGE_TYPES);
  const scope = normalizeEnum<CapScope>(alert.scope, SCOPES);
  const sentAt = isoOrNull(alert.sent);
  const rssMs = rssItem.pubDate ? Date.parse(rssItem.pubDate) : Number.NaN;
  const primaryInfo = infos.find((info) => info.language === primaryInfoLanguage) ?? infos[0] ?? null;
  const webRaw = rawInfos.map((info) => asRecord(info)?.web).find((value) => Boolean(value));
  const complete =
    Boolean(cleanText(alert.identifier, 160)) &&
    Boolean(sentAt) &&
    status !== 'unknown' &&
    messageType !== 'unknown' &&
    scope !== 'unknown' &&
    Boolean(primaryInfo) &&
    primaryInfoLanguage !== null &&
    isCompleteInfo(primaryInfo as CapInfoText);
  if (!complete) warnings.push('cap_detail_incomplete');
  return {
    alert: {
      id: identifier,
      source: 'bmd-cap',
      feedTitle: cleanText(rssItem.title, 500),
      rssPublishedAt: Number.isFinite(rssMs) ? new Date(rssMs).toISOString() : null,
      status,
      messageType,
      scope,
      references: parseReferences(alert.references),
      sentAt,
      infos,
      primaryInfoLanguage,
      webUrl: allowedWebUrl(webRaw),
      capUrl: allowedCapUrl(rssItem.link),
      detailStatus: complete ? 'complete' : 'partial',
    },
    warnings,
  };
}

async function fetchTextLimited(
  url: string,
  fetchImpl: typeof fetch,
  maxBytes: number,
  deadlineMs: number,
): Promise<string> {
  const remaining = deadlineMs - Date.now();
  if (remaining <= 50) throw new CapUpstreamError('cap_upstream_unavailable', 'CAP fetch deadline exceeded');
  let response: Response;
  try {
    response = await fetchImpl(url, {
      headers: {
        accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.5',
        'user-agent': 'BangladeshWatcherCAPProxy/1.0',
      },
      signal: AbortSignal.timeout(Math.max(50, Math.min(CAP_LIMITS.timeframeMs, remaining))),
    });
  } catch {
    throw new CapUpstreamError('cap_upstream_unavailable', 'BMD CAP upstream request failed');
  }
  if (!response.ok) {
    throw new CapUpstreamError('cap_upstream_unavailable', `BMD CAP upstream returned ${response.status}`);
  }
  const declared = Number(response.headers.get('content-length') ?? '0');
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new CapUpstreamError('cap_upstream_invalid', 'BMD CAP upstream response too large');
  }
  const buffer = await response.arrayBuffer();
  if (buffer.byteLength > maxBytes) {
    throw new CapUpstreamError('cap_upstream_invalid', 'BMD CAP upstream response too large');
  }
  return new TextDecoder('utf-8').decode(buffer);
}

export async function fetchBmdCap(options: BmdCapFetchOptions = {}): Promise<BmdCapResponse> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const now = options.now ?? (() => new Date());
  const startedAt = Date.now();
  const rssUrl = 'https://cap.bmd.gov.bd/api/cap/rss.xml';
  const rssXml = await fetchTextLimited(
    rssUrl,
    fetchImpl,
    CAP_LIMITS.rssMaxBytes,
    startedAt + CAP_LIMITS.maxFunctionMs,
  );
  const rss = parseRss(rssXml);
  const warnings: string[] = [];
  const lastBuildMs = rss.lastBuildDate ? Date.parse(rss.lastBuildDate) : Number.NaN;
  const sourceUpdatedAt = Number.isFinite(lastBuildMs) ? new Date(lastBuildMs).toISOString() : null;
  if (!sourceUpdatedAt) warnings.push('cap_last_build_date_invalid');
  if (rss.items.length === 0) warnings.push('empty_cap_feed');

  const sharedBudget: PolygonBudget = { polygonsInAlert: 0, totalCoordinates: 0, truncated: false };
  const results = await Promise.allSettled(
    rss.items.map(async (item, index) => {
      if (item.link !== allowedCapUrl(item.link)) {
        return { alert: partialAlertFromRss(item, index), warnings: ['cap_item_link_not_allowed'] };
      }
      try {
        const capXml = await fetchTextLimited(
          item.link,
          fetchImpl,
          CAP_LIMITS.xmlMaxBytes,
          startedAt + CAP_LIMITS.maxFunctionMs,
        );
        return parseCapXml(capXml, item, index, sharedBudget);
      } catch (error) {
        const code = error instanceof CapUpstreamError ? error.code : 'cap_detail_fetch_failed';
        return { alert: partialAlertFromRss(item, index), warnings: [code] };
      }
    }),
  );

  const alerts: CapAlert[] = results.map((result, index) => {
    const item = rss.items[index];
    if (result.status === 'fulfilled') {
      warnings.push(...result.value.warnings);
      return result.value.alert;
    }
    warnings.push('cap_detail_fetch_failed');
    return partialAlertFromRss(
      item ?? { title: null, link: null, description: null, pubDate: null, guid: null },
      index,
    );
  });

  return {
    fetchedAt: now().toISOString(),
    sourceUpdatedAt,
    feedTitle: rss.channelTitle,
    copyright: rss.copyright,
    feedItemCount: rss.items.length,
    alerts,
    warnings: [...new Set(warnings)],
  };
}
