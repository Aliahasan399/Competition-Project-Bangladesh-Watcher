import { z } from 'zod';
import type { BmdCapResponse } from '../../types/cap';
import { ProviderError } from './http';

const nullableString = z.string().nullable();
const CapPolygonSchema = z.object({ coordinates: z.array(z.tuple([z.number(), z.number()])) });
const CapAreaSchema = z.object({ description: z.string(), polygons: z.array(CapPolygonSchema) });
const CapInfoSchema = z.object({
  language: z.string(),
  event: z.string(),
  category: nullableString,
  headline: nullableString,
  description: nullableString,
  instruction: nullableString,
  severity: z.enum(['minor', 'moderate', 'severe', 'extreme', 'unknown']),
  urgency: z.enum(['immediate', 'expected', 'future', 'past', 'unknown']),
  certainty: z.enum(['observed', 'likely', 'possible', 'unlikely', 'unknown']),
  effectiveAt: nullableString,
  onsetAt: nullableString,
  expiresAt: nullableString,
  areas: z.array(CapAreaSchema),
});
const CapAlertSchema = z.object({
  id: z.string(),
  source: z.literal('bmd-cap'),
  feedTitle: nullableString,
  rssPublishedAt: nullableString,
  status: z.enum(['actual', 'exercise', 'system', 'test', 'draft', 'unknown']),
  messageType: z.enum(['alert', 'update', 'cancel', 'ack', 'error', 'unknown']),
  scope: z.enum(['public', 'restricted', 'private', 'unknown']),
  references: z.array(z.object({ sender: z.string(), identifier: z.string(), sentAt: nullableString })),
  sentAt: nullableString,
  infos: z.array(CapInfoSchema),
  primaryInfoLanguage: nullableString,
  webUrl: z.string(),
  capUrl: z.string(),
  detailStatus: z.enum(['complete', 'partial']),
});
const BmdCapResponseSchema = z.object({
  fetchedAt: z.string(),
  sourceUpdatedAt: nullableString,
  feedTitle: nullableString,
  copyright: nullableString,
  feedItemCount: z.number(),
  alerts: z.array(CapAlertSchema),
  warnings: z.array(z.string()),
});

export async function fetchBmdCapClient(options: { fetchImpl?: typeof fetch } = {}): Promise<BmdCapResponse> {
  const fetchImpl = options.fetchImpl ?? fetch;
  let response: Response;
  try {
    response = await fetchImpl('/api/bmd-cap', {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(12_000),
    });
  } catch {
    throw new ProviderError({ code: 'network', providerId: 'bmd-cap', message: 'CAP proxy request failed' });
  }
  if (!response.ok) {
    const code = response.status === 429 ? 'rate_limited' : response.status === 403 ? 'blocked' : 'http';
    throw new ProviderError({
      code,
      providerId: 'bmd-cap',
      status: response.status,
      message: `CAP proxy returned HTTP ${response.status}`,
    });
  }
  let raw: unknown;
  try {
    raw = await response.json();
  } catch {
    throw new ProviderError({
      code: 'schema',
      providerId: 'bmd-cap',
      message: 'CAP proxy returned invalid JSON',
    });
  }
  const parsed = BmdCapResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ProviderError({
      code: 'schema',
      providerId: 'bmd-cap',
      message: 'CAP proxy payload failed validation',
    });
  }
  return parsed.data;
}
