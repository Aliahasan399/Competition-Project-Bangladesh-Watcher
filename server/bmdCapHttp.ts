import { CapUpstreamError, fetchBmdCap, type BmdCapFetchOptions } from './bmdCapCore.js';

/**
 * Minimal structural HTTP types so the serverless entry compiles cleanly in
 * Vercel's function build without depending on @types/node. Node's
 * IncomingMessage/ServerResponse satisfy these shapes.
 */
export interface HttpRequestLike {
  method?: string;
}

export interface HttpResponseLike {
  statusCode: number;
  setHeader(name: string, value: string | number | readonly string[]): unknown;
  end(chunk?: string): unknown;
}

function sendJson(
  res: HttpResponseLike,
  status: number,
  body: unknown,
  extraHeaders: Record<string, string> = {},
): void {
  const payload = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  for (const [key, value] of Object.entries(extraHeaders)) res.setHeader(key, value);
  res.end(payload);
}

export async function handleBmdCapHttp(
  req: HttpRequestLike,
  res: HttpResponseLike,
  options: BmdCapFetchOptions = {},
): Promise<void> {
  if (req.method !== 'GET') {
    sendJson(
      res,
      405,
      { error: { code: 'method_not_allowed', message: 'Only GET is supported.' } },
      { Allow: 'GET', 'Cache-Control': 'no-store' },
    );
    return;
  }
  try {
    const response = await fetchBmdCap(options);
    sendJson(res, 200, response, {
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    });
  } catch (error) {
    const fetchedAt = new Date().toISOString();
    if (error instanceof CapUpstreamError) {
      sendJson(
        res,
        502,
        { error: { code: error.code, message: 'BMD CAP feed could not be reached.' }, fetchedAt },
        { 'Cache-Control': 'no-store' },
      );
      return;
    }
    sendJson(
      res,
      500,
      { error: { code: 'cap_internal_error', message: 'BMD CAP data could not be processed.' }, fetchedAt },
      { 'Cache-Control': 'no-store' },
    );
  }
}
