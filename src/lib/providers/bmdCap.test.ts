import { describe, expect, it } from 'vitest';
import { fetchBmdCapClient } from './bmdCap';
import { ProviderError } from './http';
import type { BmdCapResponse } from '../../types/cap';

const validResponse: BmdCapResponse = {
  fetchedAt: '2026-12-25T08:00:00.000Z',
  sourceUpdatedAt: '2026-12-25T07:50:00.000Z',
  feedTitle: 'BMD CAP Alert',
  copyright: 'public domain',
  feedItemCount: 0,
  alerts: [],
  warnings: [],
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('BMD CAP client (same-origin proxy contract)', () => {
  it('requests /api/bmd-cap and accepts a valid response', async () => {
    let requested = '';
    const fetchImpl: typeof fetch = async (input) => {
      requested = typeof input === 'string' ? input : input.toString();
      return jsonResponse(validResponse);
    };
    const result = await fetchBmdCapClient({ fetchImpl });
    expect(requested).toBe('/api/bmd-cap');
    expect(result).toEqual(validResponse);
  });

  it('maps proxy failures to typed ProviderError codes', async () => {
    await expect(
      fetchBmdCapClient({
        fetchImpl: async () => jsonResponse({ error: { code: 'cap_upstream_unavailable' } }, 502),
      }),
    ).rejects.toMatchObject({ providerId: 'bmd-cap', code: 'http', status: 502 });
    await expect(
      fetchBmdCapClient({ fetchImpl: async () => jsonResponse({ error: {} }, 429) }),
    ).rejects.toMatchObject({ code: 'rate_limited' });
    await expect(
      fetchBmdCapClient({ fetchImpl: async () => jsonResponse({ error: {} }, 403) }),
    ).rejects.toMatchObject({ code: 'blocked' });
    await expect(
      fetchBmdCapClient({
        fetchImpl: async () => {
          throw new TypeError('connection refused');
        },
      }),
    ).rejects.toMatchObject({ code: 'network' });
  });

  it('rejects non-JSON or schema-invalid proxy payloads', async () => {
    await expect(
      fetchBmdCapClient({ fetchImpl: async () => jsonResponse('<html>oops</html>') }),
    ).rejects.toMatchObject({
      code: 'schema',
    });
    await expect(
      fetchBmdCapClient({
        fetchImpl: async () => jsonResponse({ fetchedAt: '2026-12-25T08:00:00.000Z', alerts: [] }),
      }),
    ).rejects.toBeInstanceOf(ProviderError);
    await expect(
      fetchBmdCapClient({ fetchImpl: async () => jsonResponse({ ...validResponse, alerts: [{ id: 123 }] }) }),
    ).rejects.toMatchObject({ code: 'schema' });
  });
});
