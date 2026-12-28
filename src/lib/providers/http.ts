import type { ZodType } from 'zod';
import type { ProviderId } from '../../types/domain';

export type ProviderErrorCode =
  'timeout' | 'network' | 'http' | 'rate_limited' | 'blocked' | 'schema' | 'unknown';

export class ProviderError extends Error {
  readonly code: ProviderErrorCode;
  readonly providerId: ProviderId;
  readonly status: number | null;
  readonly retryable: boolean;

  constructor(args: {
    code: ProviderErrorCode;
    providerId: ProviderId;
    message: string;
    status?: number | null;
    retryable?: boolean;
  }) {
    super(args.message);
    this.name = 'ProviderError';
    this.code = args.code;
    this.providerId = args.providerId;
    this.status = args.status ?? null;
    this.retryable =
      args.retryable ?? (args.code === 'timeout' || args.code === 'network' || args.code === 'rate_limited');
  }
}

export const PROVIDER_ERROR_BN: Record<ProviderErrorCode, string> = {
  timeout: 'সূত্র সময়মতো উত্তর দেয়নি',
  network: 'সূত্রের সঙ্গে সংযোগ করা যায়নি',
  http: 'সূত্র এখন সমস্যার সম্মুখীন',
  rate_limited: 'সূত্রে অনুরোধের সীমা পূর্ণ হয়েছে',
  blocked: 'সূত্রে প্রবেশাধিকার নেই',
  schema: 'সূত্রের তথ্য বোঝা যায়নি',
  unknown: 'সূত্র থেকে তথ্য আনা যায়নি',
};

function isAbortLike(error: unknown): boolean {
  return error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
}

export async function fetchWithTimeout(
  url: string,
  options: { providerId: ProviderId; timeoutMs?: number; fetchImpl?: typeof fetch },
): Promise<Response> {
  const { providerId, timeoutMs = 10_000, fetchImpl = fetch } = options;
  let response: Response;
  try {
    response = await fetchImpl(url, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    if (isAbortLike(error)) {
      throw new ProviderError({ code: 'timeout', providerId, message: 'Provider request timed out' });
    }
    throw new ProviderError({ code: 'network', providerId, message: 'Provider network request failed' });
  }
  if (!response.ok) {
    const status = response.status;
    const code: ProviderErrorCode =
      status === 429 ? 'rate_limited' : status === 401 || status === 403 ? 'blocked' : 'http';
    throw new ProviderError({
      code,
      providerId,
      status,
      message: `Provider returned HTTP ${status}`,
    });
  }
  return response;
}

export async function fetchJson<T>(args: {
  url: string;
  providerId: ProviderId;
  schema: ZodType<T>;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  now?: Date;
}): Promise<{ data: T; fetchedAt: string }> {
  const response = await fetchWithTimeout(args.url, {
    providerId: args.providerId,
    timeoutMs: args.timeoutMs,
    fetchImpl: args.fetchImpl,
  });
  let raw: unknown;
  try {
    raw = await response.json();
  } catch {
    throw new ProviderError({
      code: 'schema',
      providerId: args.providerId,
      message: 'Provider returned invalid JSON',
    });
  }
  const parsed = args.schema.safeParse(raw);
  if (!parsed.success) {
    throw new ProviderError({
      code: 'schema',
      providerId: args.providerId,
      message: 'Provider payload failed validation',
    });
  }
  return { data: parsed.data, fetchedAt: (args.now ?? new Date()).toISOString() };
}
