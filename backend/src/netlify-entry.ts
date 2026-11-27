/**
 * Netlify Functions entry point for the Express backend
 * This exports the Express app without starting the HTTP server
 */

import { createApp } from "./app";
import { initDatabase } from "./lib/prisma";
import { env } from "./config/env";

// Initialize database connection
let dbInitialized = false;
async function ensureDbInitialized() {
  if (!dbInitialized) {
    await initDatabase();
    dbInitialized = true;
  }
}

// Create the Express app
const app = createApp();

// Middleware to ensure DB is initialized before handling requests
app.use(async (_req, _res, next) => {
  try {
    await ensureDbInitialized();
    next();
  } catch (error) {
    console.error("Database initialization failed:", error);
    next(error);
  }
});

// Export the app for serverless-http
export default app;