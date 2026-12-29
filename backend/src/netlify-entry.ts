/**
 * Netlify Functions entry point for the Express backend.
 * Exports the Express app without starting the HTTP server.
 *
 * Serverless specifics:
 *   - The database connection is initialised before any route runs (the old
 *     middleware was appended after the routers, so it never ran).
 *   - In-process schedulers and socket.io are not started; point an external
 *     scheduler / Netlify scheduled function at POST /api/v1/cron/tick with
 *     CRON_SECRET instead.
 *   - Local disk is ephemeral: uploads must use S3-compatible storage, and the
 *     startup log warns loudly when it is not configured.
 */

import { createApp } from "./app";
import { initDatabase } from "./lib/prisma";
import { env } from "./config/env";
import { logger } from "./lib/logger";

let dbInitialized = false;
async function ensureDbInitialized() {
  if (!dbInitialized) {
    await initDatabase();
    dbInitialized = true;
  }
}

const usesS3 = Boolean(env.S3_BUCKET && env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY);
if (!usesS3) {
  logger.warn(
    "Netlify/serverless deploy without S3 storage: uploads written to local disk will disappear on the next cold start. Set S3_BUCKET, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY.",
  );
}
if (!env.CRON_SECRET) {
  logger.warn(
    "CRON_SECRET is not set: POST /api/v1/cron/tick is disabled and scheduled jobs (digest, follow-ups, invoice overdue, webhook retries...) will not run on a serverless deploy.",
  );
}
if (!env.STRIPE_WEBHOOK_SECRET && !env.STRIPE_PLATFORM_WEBHOOK_SECRET && !env.PAYPAL_WEBHOOK_ID) {
  logger.warn("No payment provider webhook secret configured; online invoice/platform payments will stay pending.");
}

// Create the Express app and install DB init before the routes are mounted.
const app = createApp({
  beforeRoutes: (instance) => {
    instance.use(async (_req, _res, next) => {
      try {
        await ensureDbInitialized();
        next();
      } catch (error) {
        console.error("Database initialization failed:", error);
        next(error);
      }
    });
  },
});

export default app;
