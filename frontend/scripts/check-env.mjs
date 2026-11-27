#!/usr/bin/env node
/**
 * Refuses to build a production bundle that cannot reach its API.
 *
 * `bun run build` / `npm run build` runs this first (package.json "prebuild").
 * The same rules are enforced again at runtime in src/lib/api/client.ts, so a
 * bundle built by another tool still fails loudly instead of shipping a UI
 * that points at localhost.
 *
 * Reads VITE_API_URL / VITE_WS_URL from the environment, falling back to the
 * project's .env files the way Vite does.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function readEnvFile(name) {
  const path = join(root, name);
  if (!existsSync(path)) return {};
  const out = {};
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
    if (!match) continue;
    const key = match[1];
    let value = match[2] ?? "";
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

// Vite's precedence: mode-specific file first, then the shared one.
readEnvFile(".env.production");
readEnvFile(".env");

const apiUrl = (process.env.VITE_API_URL ?? "").trim();
const wsUrl = (process.env.VITE_WS_URL ?? "").trim();
const problems = [];

const isLocalhost = (host) =>
  /^(localhost|127\.|0\.0\.0\.0|\[::1\]|::1)/i.test(host.replace(/^\[|\]$/g, ""));

function checkUrl(label, raw, { required }) {
  if (!raw) {
    if (required) problems.push(`${label} is required for a production build.`);
    return;
  }
  let url;
  try {
    url = new URL(raw);
  } catch {
    problems.push(`${label} is not a valid absolute URL: ${raw}`);
    return;
  }
  if (url.protocol !== "https:") {
    problems.push(`${label} must use HTTPS in production (got ${url.protocol}//${url.host}).`);
  }
  if (isLocalhost(url.hostname)) {
    problems.push(`${label} must not point at localhost in production (got ${url.hostname}).`);
  }
}

checkUrl("VITE_API_URL", apiUrl, { required: true });
checkUrl("VITE_WS_URL", wsUrl, { required: false });

if (problems.length > 0) {
  console.error("✖ Production build blocked by environment configuration:\n");
  for (const problem of problems) console.error(`  • ${problem}`);
  console.error(
    "\nSet these in the hosting provider's environment (see .env.example), then build again.",
  );
  process.exit(1);
}

console.log(`✔ API origin for this build: ${apiUrl}`);
