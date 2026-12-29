/**
 * Redis-backed stores for express-rate-limit and small throttles.
 *
 * Why not rely on express-rate-limit's default MemoryStore in production:
 * every API replica would have its own bucket, so an attacker gets N times the
 * budget and a restart forgets every counter. When REDIS_URL is set the counter
 * lives in Redis (atomic INCR + PEXPIRE Lua script); if Redis is temporarily
 * unreachable each operation degrades to the old in-memory behaviour instead of
 * failing the request.
 */

import type { Store } from "express-rate-limit";
import { env } from "../config/env";
import { getRedis } from "./redis";

type MemoryEntry = { count: number; resetAt: number };

const INCR_WINDOW_SCRIPT = `
local hits = redis.call('INCR', KEYS[1])
if hits == 1 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
end
local ttl = redis.call('PTTL', KEYS[1])
if ttl < 0 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
  ttl = tonumber(ARGV[1])
end
return {hits, ttl}
`;

function sweep(map: Map<string, MemoryEntry>, now = Date.now()) {
  if (map.size < 1_000) return;
  for (const [key, entry] of map) {
    if (entry.resetAt <= now) map.delete(key);
  }
}

/** Atomic fixed-window increment. Returns null when Redis is unavailable. */
export async function redisIncrWindow(
  key: string,
  windowMs: number,
): Promise<{ hits: number; resetAt: number } | null> {
  try {
    const client = await getRedis();
    if (!client) return null;
    const result = (await client.eval(INCR_WINDOW_SCRIPT, {
      keys: [key],
      arguments: [String(windowMs)],
    })) as [number, number];
    const hits = Number(result?.[0] ?? 0);
    const ttl = Math.max(1, Number(result?.[1] ?? windowMs));
    return { hits, resetAt: Date.now() + ttl };
  } catch {
    return null;
  }
}

const defaultWindowMemory = new Map<string, MemoryEntry>();

/**
 * Generic fixed-window throttle with Redis + in-memory fallback.
 * Returns true while the caller is under the limit.
 */
export async function hitWindow(
  key: string,
  windowMs: number,
  max: number,
  memory = defaultWindowMemory,
): Promise<boolean> {
  const remote = await redisIncrWindow(key, windowMs);
  if (remote) return remote.hits <= max;

  const now = Date.now();
  sweep(memory, now);
  const entry = memory.get(key);
  if (!entry || entry.resetAt <= now) {
    memory.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  entry.count += 1;
  return entry.count <= max;
}

/** express-rate-limit Store implementation backed by Redis with memory fallback. */
export class HybridRateLimitStore implements Store {
  readonly prefix: string;
  private windowMs: number;
  private memory = new Map<string, MemoryEntry>();

  constructor(name: string, windowMs: number) {
    this.prefix = `rl:${name}:`;
    this.windowMs = windowMs;
  }

  async increment(key: string): Promise<{ totalHits: number; resetTime: Date | undefined }> {
    const redisKey = `${this.prefix}${key}`;
    const remote = await redisIncrWindow(redisKey, this.windowMs);
    if (remote) {
      return { totalHits: remote.hits, resetTime: new Date(remote.resetAt) };
    }

    const now = Date.now();
    sweep(this.memory, now);
    const existing = this.memory.get(key);
    if (!existing || existing.resetAt <= now) {
      const entry = { count: 1, resetAt: now + this.windowMs };
      this.memory.set(key, entry);
      return { totalHits: 1, resetTime: new Date(entry.resetAt) };
    }
    existing.count += 1;
    return { totalHits: existing.count, resetTime: new Date(existing.resetAt) };
  }

  async decrement(key: string): Promise<void> {
    const redisKey = `${this.prefix}${key}`;
    try {
      const client = await getRedis();
      if (client) {
        const value = await client.decr(redisKey);
        if (value < 0) await client.del(redisKey);
        return;
      }
    } catch {
      // fall through to memory
    }
    const existing = this.memory.get(key);
    if (existing && existing.count > 0) existing.count -= 1;
  }

  async resetKey(key: string): Promise<void> {
    this.memory.delete(key);
    try {
      const client = await getRedis();
      if (client) await client.del(`${this.prefix}${key}`);
    } catch {
      // ignore
    }
  }

  async resetAll(): Promise<void> {
    this.memory.clear();
  }
}

export function createRateLimitStore(name: string, windowMs = env.RATE_LIMIT_WINDOW_MS): Store {
  return new HybridRateLimitStore(name, windowMs);
}
