/**
 * Simple in-memory sliding-window rate limiter.
 * Works for single-instance deployments. For multi-instance, replace with
 * Upstash Redis or similar shared store.
 */

interface WindowEntry {
  timestamps: number[];
  lastCleanup: number;
}

const store = new Map<string, WindowEntry>();
const CLEANUP_INTERVAL = 5 * 60 * 1000; // clean stale keys every 5 min

function getEntry(key: string): WindowEntry {
  const existing = store.get(key);
  if (existing) return existing;
  const entry: WindowEntry = { timestamps: [], lastCleanup: Date.now() };
  store.set(key, entry);
  return entry;
}

/**
 * Check whether the given key is within its rate limit.
 * @param key       Unique key (e.g. `ai:${userId}`)
 * @param max       Maximum requests allowed in the window
 * @param windowMs  Rolling window duration in milliseconds
 * @returns `{ allowed: true }` or `{ allowed: false, retryAfterMs: number }`
 */
export function checkRateLimit(
  key: string,
  max: number,
  windowMs: number
): { allowed: boolean; retryAfterMs?: number } {
  const now = Date.now();
  const windowStart = now - windowMs;
  const entry = getEntry(key);

  // Prune timestamps outside the window
  entry.timestamps = entry.timestamps.filter((t) => t > windowStart);

  if (entry.timestamps.length >= max) {
    const oldest = entry.timestamps[0];
    return { allowed: false, retryAfterMs: oldest + windowMs - now };
  }

  entry.timestamps.push(now);

  // Periodic global cleanup to prevent memory leaks
  if (now - entry.lastCleanup > CLEANUP_INTERVAL) {
    entry.lastCleanup = now;
    for (const [k, v] of store.entries()) {
      if (v.timestamps.length === 0 || v.timestamps[v.timestamps.length - 1] < windowStart) {
        store.delete(k);
      }
    }
  }

  return { allowed: true };
}

// Pre-built helpers for common scenarios
export const AI_LIMIT = { max: 20, windowMs: 60_000 };        // 20 req/min
export const MFA_LIMIT = { max: 5, windowMs: 15 * 60_000 };   // 5 attempts/15 min
