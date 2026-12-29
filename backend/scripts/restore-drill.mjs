#!/usr/bin/env node
/**
 * Restore drill — proves a backup can actually be verified and opened.
 *
 * Finds the newest backup manifest, checks the SHA-256 of both the database
 * and uploads archives, decrypts them into a timestamped scratch directory,
 * validates the decrypted artefacts (SQL header, gzip archive listing), and
 * optionally applies the dump to a *disposable* target database when
 * `--target-database-url` is supplied.
 *
 * Usage:
 *   node scripts/restore-drill.mjs [--backup-dir data/backups] [--out dir] \
 *     [--target-database-url postgres://.../traveldesk_restore_test] [--keep]
 *
 * Exit code 0 means the drill passed. Never point --target-database-url at
 * production: the dump begins with DROP/CREATE statements (pg_dump --clean).
 */

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
function arg(name, fallback = "") {
  const index = args.indexOf(`--${name}`);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
}
const hasFlag = (name) => args.includes(`--${name}`);

const backupDir = resolve(process.cwd(), arg("backup-dir", process.env.BACKUP_DIR ?? "data/backups"));
const keep = hasFlag("keep");
const targetUrl = arg("target-database-url", "");
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const outDir = resolve(process.cwd(), arg("out", `data/restore-drill-${stamp}`));

function log(message) {
  console.log(`[restore-drill] ${message}`);
}
function fail(message) {
  console.error(`[restore-drill] FAIL: ${message}`);
  if (!keep) rmSync(outDir, { recursive: true, force: true });
  process.exit(1);
}

function sha256(file) {
  return new Promise((resolveHash, reject) => {
    const hash = createHash("sha256");
    const stream = createReadStream(file);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("end", () => resolveHash(hash.digest("hex")));
    stream.on("error", reject);
  });
}

async function main() {
  if (!existsSync(backupDir)) fail(`backup directory not found: ${backupDir}`);
  const manifests = readdirSync(backupDir)
    .filter((file) => file.startsWith("traveldesk-manifest-") && file.endsWith(".json"))
    .sort()
    .reverse();
  if (manifests.length === 0) fail("no backup manifest found");

  const manifestPath = join(backupDir, manifests[0]);
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  log(`Manifest: ${manifestPath} (created ${manifest.createdAt ?? "unknown"})`);

  const dbFile = manifest.database?.file ? join(backupDir, manifest.database.file) : "";
  const uploadsFile = manifest.uploads?.file ? join(backupDir, manifest.uploads.file) : "";
  if (!dbFile || !existsSync(dbFile)) fail("database backup file listed in manifest is missing");

  const checks = [
    ["database", dbFile, manifest.database?.sha256],
    ...(uploadsFile && manifest.uploads?.sha256 ? [["uploads", uploadsFile, manifest.uploads.sha256]] : []),
  ];
  for (const [kind, file, expected] of checks) {
    if (!existsSync(file)) fail(`${kind} backup file is missing: ${file}`);
    if (expected) {
      const actual = await sha256(file);
      if (actual !== expected) fail(`${kind} checksum mismatch (manifest ${expected.slice(0, 12)}..., actual ${actual.slice(0, 12)}...)`);
      log(`${kind} checksum OK (${actual.slice(0, 12)}...)`);
    }
  }

  mkdirSync(outDir, { recursive: true });
  const restoreArgs = [join(here, "restore-backup.mjs"), "--db", dbFile, "--out", outDir];
  if (uploadsFile) restoreArgs.push("--uploads", uploadsFile);
  const restore = spawnSync(process.execPath, restoreArgs, {
    cwd: process.cwd(),
    env: process.env,
    encoding: "utf8",
  });
  if (restore.status !== 0) fail(`decryption failed: ${restore.stderr || restore.stdout}`);

  const sqlPath = join(outDir, "database.sql");
  const sqlHead = readFileSync(sqlPath).subarray(0, 64).toString("utf8");
  if (!/^--/.test(sqlHead) && !/^SET |^CREATE |^DROP /.test(sqlHead)) {
    fail("decrypted database dump does not look like plain SQL (wrong key or corrupted archive)");
  }
  log(`Database dump decrypted and looks like SQL (${sqlPath})`);

  if (uploadsFile) {
    const archivePath = join(outDir, "uploads.tar.gz");
    const magic = readFileSync(archivePath).subarray(0, 2).toString("hex");
    if (magic !== "1f8b") fail("decrypted uploads archive is not gzip");
    const listing = spawnSync("tar", ["-tzf", archivePath], { encoding: "utf8" });
    if (listing.status !== 0) fail(`uploads archive is not a readable tar.gz: ${listing.stderr}`);
    log(`Uploads archive OK (${listing.stdout.trim().split(/\r?\n/).filter(Boolean).length} entries)`);
  }

  if (targetUrl) {
    if (!/^postgres(ql)?:\/\//.test(targetUrl)) fail("--target-database-url must be a postgres:// URL");
    const psql = spawnSync("psql", [targetUrl, "-v", "ON_ERROR_STOP=1", "-f", sqlPath], {
      encoding: "utf8",
    });
    if (psql.status !== 0) fail(`psql restore into target database failed: ${psql.stderr.slice(0, 500)}`);
    log("Database dump applied to the target database successfully");
  } else {
    log("Skipped live DB restore (pass --target-database-url pointing at a scratch database to apply it)");
  }

  if (!keep) {
    rmSync(outDir, { recursive: true, force: true });
    log("Cleaned up scratch directory (pass --keep to retain decrypted artefacts)");
  }
  log("RESTORE DRILL PASSED");
}

main().catch((error) => fail(error?.message ?? String(error)));
