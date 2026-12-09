import { createHash } from 'crypto';

// Fixed-window counters kept in a Redis that every serverless instance shares
// (Upstash, which is also what Vercel's KV / Upstash integration creates). It
// talks to Upstash's REST API with fetch, so there is no client library.
//
// It is off unless the URL and token are set. Vercel's integration sets
// KV_REST_API_URL / KV_REST_API_TOKEN; an Upstash database made by hand gives
// UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN. Either pair works.

export type SharedStore = { url: string; token: string };

export function sharedStoreFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): SharedStore | null {
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

// Client addresses are stored hashed, never as typed.
export function hashKey(value: string): string {
  return createHash('sha256').update(value).digest('hex').slice(0, 32);
}

const REQUEST_TIMEOUT_MS = 2_000;

// Counts one hit on `name` in the current window and returns the count so far
// in that window, this hit included. Throws when the store cannot be reached
// or answers with an error; the caller decides what to do then.
export async function countHit(
  store: SharedStore,
  name: string,
  windowMs: number,
  now: number = Date.now(),
): Promise<number> {
  const windowStart = Math.floor(now / windowMs);
  const key = `${name}:${windowStart}`;
  const ttlSeconds = String(Math.ceil(windowMs / 1000));

  // SET ... NX gives the key its expiry once; INCR then counts. Both run in
  // one round trip.
  const response = await fetch(`${store.url}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${store.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify([
      ['SET', key, '0', 'EX', ttlSeconds, 'NX'],
      ['INCR', key],
    ]),
    cache: 'no-store',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`shared rate limit store answered ${response.status}`);
  }

  const results = (await response.json()) as Array<{
    result?: unknown;
    error?: string;
  }>;
  const count = Array.isArray(results) ? results[1]?.result : undefined;
  if (typeof count !== 'number') {
    throw new Error('shared rate limit store gave no count');
  }
  return count;
}
