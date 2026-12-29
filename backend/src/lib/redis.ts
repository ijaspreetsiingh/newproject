/**
 * Shared Redis client (lazy, optional).
 *
 * Redis is optional for a single-node install, but production deployments use
 * it for three things that must work across processes:
 *   - rate limiting and brute-force throttles (no per-node blind spots),
 *   - the public customer-portal lookup throttle,
 *   - socket.io fan-out between API replicas.
 *
 * Every caller must treat "no Redis" as a soft degradation: the in-memory
 * fallback keeps working on one node, and the process logs one warning.
 */

import { createClient, type RedisClientType } from "redis";
import { env } from "../config/env";
import { logger } from "./logger";

// Match the concrete client type returned by createClient() with default generics.
export type RedisClient = RedisClientType<{}, {}, {}, 3, {}>;

let clientPromise: Promise<RedisClient | null> | null = null;
let warned = false;
let lastFailureAt = 0;
const RETRY_AFTER_MS = 30_000;

function logFallback(error: unknown) {
  if (warned && Date.now() - lastFailureAt < RETRY_AFTER_MS) return;
  warned = true;
  lastFailureAt = Date.now();
  logger.warn(
    { err: (error as Error)?.message ?? String(error) },
    "Redis unavailable — falling back to in-memory rate limiting/throttling on this node",
  );
}

/** Returns a connected Redis client, or null when not configured/unreachable. */
export async function getRedis(): Promise<RedisClient | null> {
  if (!env.REDIS_URL) return null;
  if (!clientPromise) {
    clientPromise = (async () => {
      const client = createClient({
        url: env.REDIS_URL,
        socket: {
          // Keep failure fast: request path awaits this before falling back to
          // per-process memory counters. A bounded reconnect stops connect()
          // from hanging forever when Redis is down at boot.
          connectTimeout: 1_500,
          reconnectStrategy: (retries) => (retries >= 1 ? false : 150),
        },
      });
      // node-redis emits 'error' on every reconnect attempt; without a listener
      // that becomes an unhandled error event and crashes the process.
      client.on("error", (error) => {
        logFallback(error);
      });
      try {
        await client.connect();
        return client;
      } catch (error) {
        logFallback(error);
        try {
          await client.disconnect();
        } catch {
          // ignore
        }
        // Allow a later caller to retry after the backoff window.
        setTimeout(() => {
          clientPromise = null;
        }, RETRY_AFTER_MS).unref?.();
        return null;
      }
    })();
  }
  const client = await clientPromise;
  if (client && !client.isReady) {
    // The connection dropped after being established: degrade to memory now
    // and rebuild the shared client after the backoff window.
    setTimeout(() => {
      clientPromise = null;
    }, RETRY_AFTER_MS).unref?.();
    return null;
  }
  return client;
}

/** Derived duplicate connection (needed by the socket.io Redis adapter). */
export async function getRedisDuplicate(): Promise<RedisClient | null> {
  const base = await getRedis();
  if (!base) return null;
  try {
    const duplicate = base.duplicate();
    duplicate.on("error", (error) => logFallback(error));
    await duplicate.connect();
    return duplicate;
  } catch (error) {
    logFallback(error);
    return null;
  }
}

export type RedisHealth = "up" | "down" | "not-configured";

export async function redisHealth(): Promise<RedisHealth> {
  if (!env.REDIS_URL) return "not-configured";
  try {
    const client = await getRedis();
    if (!client) return "down";
    const pong = await Promise.race([
      client.ping(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("redis ping timeout")), 1_500).unref?.(),
      ),
    ]);
    return pong === "PONG" ? "up" : "down";
  } catch {
    return "down";
  }
}

export async function closeRedis(): Promise<void> {
  if (!clientPromise) return;
  const pending = clientPromise;
  clientPromise = null;
  try {
    const client = await pending;
    if (client?.isOpen) await client.quit();
  } catch {
    // ignore shutdown errors
  }
}
