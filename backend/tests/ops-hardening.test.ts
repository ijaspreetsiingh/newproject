import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { env } from "../src/config/env";

const app = createApp();
const originalCronSecret = env.CRON_SECRET;

afterAll(() => {
  env.CRON_SECRET = originalCronSecret;
});

describe("cron tick endpoint", () => {
  it("is disabled (404) when CRON_SECRET is not configured", async () => {
    env.CRON_SECRET = "";
    const res = await request(app).post("/api/v1/cron/tick").send({});
    expect(res.status).toBe(404);
  });

  it("requires the configured secret and returns 401 for missing/wrong values", async () => {
    env.CRON_SECRET = "cron-secret-for-test";
    const missing = await request(app).post("/api/v1/cron/tick").send({});
    expect(missing.status).toBe(401);
    const wrong = await request(app)
      .post("/api/v1/cron/tick")
      .set("x-cron-secret", "wrong-secret")
      .send({});
    expect(wrong.status).toBe(401);
  });

  it("accepts the secret via header or bearer and can select jobs (empty selection is safe)", async () => {
    env.CRON_SECRET = "cron-secret-for-test";
    const headerRes = await request(app)
      .post("/api/v1/cron/tick")
      .set("x-cron-secret", "cron-secret-for-test")
      .send({ jobs: "__no_such_job__" });
    expect(headerRes.status).toBe(200);
    expect(headerRes.body.success).toBe(true);
    expect(headerRes.body.data.ok).toBe(0);

    const bearerRes = await request(app)
      .post("/api/v1/cron/tick")
      .set("authorization", "Bearer cron-secret-for-test")
      .send({ jobs: "__no_such_job__" });
    expect(bearerRes.status).toBe(200);
  });
});

describe("restore drill script", () => {
  const workDir = join(process.cwd(), "data", `__restore_drill_test-${Date.now()}`);
  const backups = join(workDir, "backups");
  const sql = "-- PostgreSQL database dump\nSELECT 1;\n";

  function setup(checksumOverride?: string) {
    mkdirSync(backups, { recursive: true });
    writeFileSync(join(backups, "traveldesk-pg-20260101.sql"), sql);
    const sha = checksumOverride ?? crypto.createHash("sha256").update(sql).digest("hex");
    writeFileSync(
      join(backups, "traveldesk-manifest-20260101.json"),
      JSON.stringify({
        createdAt: "2026-01-01T00:00:00.000Z",
        database: { file: "traveldesk-pg-20260101.sql", sha256: sha },
      }),
    );
  }

  it("verifies manifest/checksum, decrypts and validates the dump", () => {
    try {
      setup();
      const result = spawnSync(
        process.execPath,
        [
          "scripts/restore-drill.mjs",
          "--backup-dir",
          backups,
          "--out",
          join(workDir, "out"),
        ],
        {
          cwd: process.cwd(),
          env: { ...process.env, BACKUP_ENCRYPTION_KEY: "" },
          encoding: "utf8",
        },
      );
      expect(result.status, result.stderr).toBe(0);
      expect(result.stdout).toContain("RESTORE DRILL PASSED");
    } finally {
      rmSync(workDir, { recursive: true, force: true });
    }
  });

  it("fails loudly when the backup file does not match the manifest checksum", () => {
    try {
      setup("0".repeat(64));
      const result = spawnSync(
        process.execPath,
        [
          "scripts/restore-drill.mjs",
          "--backup-dir",
          backups,
          "--out",
          join(workDir, "out"),
        ],
        {
          cwd: process.cwd(),
          env: { ...process.env, BACKUP_ENCRYPTION_KEY: "" },
          encoding: "utf8",
        },
      );
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("checksum mismatch");
    } finally {
      rmSync(workDir, { recursive: true, force: true });
    }
  });
});
