/**
 * Supplier credential vault — envelope encryption for BYO supplier keys.
 *
 * Layout:
 *   master key (env `CREDENTIAL_MASTER_KEY`, 32 bytes)
 *     └─ wraps a per-organisation Data Encryption Key (DEK), stored in
 *        `CredentialKey.wrappedDek`
 *          └─ encrypts each `SupplierConnection.credentialsEnc` blob
 *
 * Algorithm: AES-256-GCM, random 96-bit IV per write, auth tag stored with the
 * payload. AAD binds a ciphertext to `organizationId + supplierKey +
 * keyVersion`, so copying one workspace's blob into another fails to decrypt.
 *
 * Rules enforced here:
 *  - nothing is ever written in plain text;
 *  - decrypted values never appear in logs or thrown error messages;
 *  - callers receive credentials, never a database row, so the vault is the
 *    only place that knows how storage works.
 */
import crypto from "node:crypto";
import { Prisma, type SupplierConnection } from "@prisma/client";
import { env } from "../config/env";
import { prisma } from "../lib/prisma";
import { AppError } from "../lib/errors";
import { maskValue } from "../lib/redact";
import type {
  SupplierCredentials,
  SupplierEnvironment,
} from "./suppliers/types";

const ALGORITHM = "aes-256-gcm";
const KEY_BYTES = 32;
const IV_BYTES = 12;
const PAYLOAD_VERSION = "v1";

/** Thrown when the deployment has no master key: refuse rather than store plaintext. */
export class CredentialVaultUnavailableError extends AppError {
  constructor() {
    super(
      "The credential vault is not configured. Set CREDENTIAL_MASTER_KEY on the server before saving supplier credentials.",
      503,
      "credential_vault_unavailable",
    );
  }
}

/** Thrown when a workspace has no usable credentials for a supplier. */
export class SupplierCredentialsMissingError extends AppError {
  readonly supplierKey: string;

  constructor(supplierKey: string) {
    super(
      `No connected credentials for "${supplierKey}". Add them in Integrations → Travel Suppliers.`,
      409,
      "supplier_credentials_missing",
    );
    this.supplierKey = supplierKey;
  }
}

// ─── Master key ──────────────────────────────────────────────────────────────

export function isVaultConfigured(): boolean {
  return env.CREDENTIAL_MASTER_KEY.trim().length > 0;
}

/** For the setup screen / ops runbook — never logged automatically. */
export function generateMasterKey(): string {
  return crypto.randomBytes(KEY_BYTES).toString("base64");
}

function masterKey(): Buffer {
  const raw = env.CREDENTIAL_MASTER_KEY.trim();
  if (!raw) throw new CredentialVaultUnavailableError();

  if (/^[0-9a-fA-F]{64}$/.test(raw)) return Buffer.from(raw, "hex");

  const decoded = Buffer.from(raw, "base64");
  if (decoded.length === KEY_BYTES) return decoded;

  const utf8 = Buffer.from(raw, "utf8");
  if (utf8.length === KEY_BYTES) return utf8;

  throw new AppError(
    "CREDENTIAL_MASTER_KEY must be 32 bytes, encoded as base64 or 64 hex characters.",
    503,
    "credential_vault_misconfigured",
  );
}

// ─── AES-256-GCM primitives ──────────────────────────────────────────────────

function encryptWithKey(key: Buffer, plaintext: string, aad: string): string {
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  cipher.setAAD(Buffer.from(aad, "utf8"));
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [PAYLOAD_VERSION, iv.toString("base64"), tag.toString("base64"), encrypted.toString("base64")].join(".");
}

function decryptWithKey(key: Buffer, payload: string, aad: string): string {
  const parts = payload.split(".");
  if (parts.length !== 4 || parts[0] !== PAYLOAD_VERSION) {
    throw new AppError(
      "Stored supplier credentials are in an unknown format.",
      500,
      "credential_payload_invalid",
    );
  }
  const iv = Buffer.from(parts[1] as string, "base64");
  const tag = Buffer.from(parts[2] as string, "base64");
  const ciphertext = Buffer.from(parts[3] as string, "base64");
  if (iv.length !== IV_BYTES || tag.length !== 16) {
    throw new AppError(
      "Stored supplier credentials are corrupt.",
      500,
      "credential_payload_invalid",
    );
  }

  try {
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAAD(Buffer.from(aad, "utf8"));
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
  } catch {
    // Do not include the payload or the key in the message.
    throw new AppError(
      "Stored supplier credentials could not be decrypted. Re-enter them in Integrations → Travel Suppliers.",
      409,
      "credential_decrypt_failed",
    );
  }
}

function credentialAad(organizationId: string, supplierKey: string, keyVersion: number): string {
  return `supplier-credential:${organizationId}:${supplierKey}:${keyVersion}`;
}

function keyAad(organizationId: string, version: number): string {
  return `credential-key:${organizationId}:${version}`;
}

// ─── Per-organisation DEK ────────────────────────────────────────────────────

export type OrganizationKey = { version: number; dek: Buffer };

/**
 * Returns the organisation's active DEK, creating version 1 on first use.
 * Two simultaneous first writes are safe: the loser re-reads the winner's key.
 */
export async function ensureOrganizationKey(organizationId: string): Promise<OrganizationKey> {
  const existing = await prisma.credentialKey.findFirst({
    where: { organizationId, retiredAt: null },
    orderBy: { version: "desc" },
  });
  if (existing) {
    return {
      version: existing.version,
      dek: Buffer.from(
        decryptWithKey(masterKey(), existing.wrappedDek, keyAad(organizationId, existing.version)),
        "base64",
      ),
    };
  }

  const dek = crypto.randomBytes(KEY_BYTES);
  const wrappedDek = encryptWithKey(masterKey(), dek.toString("base64"), keyAad(organizationId, 1));

  try {
    await prisma.credentialKey.create({
      data: { organizationId, version: 1, wrappedDek },
    });
    return { version: 1, dek };
  } catch (error) {
    const isUniqueViolation =
      error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
    if (!isUniqueViolation) throw error;

    const raced = await prisma.credentialKey.findUnique({
      where: { organizationId_version: { organizationId, version: 1 } },
    });
    if (!raced) throw error;
    return {
      version: raced.version,
      dek: Buffer.from(
        decryptWithKey(masterKey(), raced.wrappedDek, keyAad(organizationId, raced.version)),
        "base64",
      ),
    };
  }
}

async function dekForVersion(organizationId: string, version: number): Promise<Buffer> {
  const key = await prisma.credentialKey.findUnique({
    where: { organizationId_version: { organizationId, version } },
  });
  if (!key) {
    throw new AppError(
      "The encryption key for these supplier credentials is missing. Re-enter the credentials.",
      409,
      "credential_key_missing",
    );
  }
  return Buffer.from(
    decryptWithKey(masterKey(), key.wrappedDek, keyAad(organizationId, version)),
    "base64",
  );
}

// ─── Encrypt / decrypt ───────────────────────────────────────────────────────

export async function encryptSupplierCredentials(
  organizationId: string,
  supplierKey: string,
  credentials: SupplierCredentials,
): Promise<{ credentialsEnc: string; keyVersion: number }> {
  const { version, dek } = await ensureOrganizationKey(organizationId);
  const credentialsEnc = encryptWithKey(
    dek,
    JSON.stringify(credentials),
    credentialAad(organizationId, supplierKey, version),
  );
  return { credentialsEnc, keyVersion: version };
}

export async function decryptSupplierCredentials(input: {
  organizationId: string;
  supplierKey: string;
  credentialsEnc: string;
  keyVersion: number;
}): Promise<SupplierCredentials> {
  if (!input.credentialsEnc) return {};
  const dek = await dekForVersion(input.organizationId, input.keyVersion);
  const json = decryptWithKey(
    dek,
    input.credentialsEnc,
    credentialAad(input.organizationId, input.supplierKey, input.keyVersion),
  );

  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new AppError(
      "Stored supplier credentials are unreadable. Re-enter them.",
      409,
      "credential_payload_invalid",
    );
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new AppError(
      "Stored supplier credentials are unreadable. Re-enter them.",
      409,
      "credential_payload_invalid",
    );
  }

  const out: SupplierCredentials = {};
  for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
    if (value === null || value === undefined) continue;
    out[key] = String(value);
  }
  return out;
}

export async function decryptConnectionCredentials(
  connection: SupplierConnection,
): Promise<SupplierCredentials> {
  return decryptSupplierCredentials({
    organizationId: connection.organizationId,
    supplierKey: connection.supplierKey,
    credentialsEnc: connection.credentialsEnc,
    keyVersion: connection.keyVersion,
  });
}

// ─── Resolution ──────────────────────────────────────────────────────────────

export type CredentialSource = "branch" | "default" | "organization";

export type ResolvedSupplierConnection = {
  connection: SupplierConnection;
  credentials: SupplierCredentials;
  source: CredentialSource;
};

/**
 * Resolution order at request time:
 *   branch-specific → organisation default → organisation connection.
 *
 * Only `connected` rows are used unless `allowUnverified` is set (the Test
 * Connection button needs to read a `pending` row it just saved).
 */
export async function resolveSupplierConnection(
  organizationId: string,
  supplierKey: string,
  options: {
    branchId?: string | null;
    environment?: SupplierEnvironment;
    allowUnverified?: boolean;
  } = {},
): Promise<ResolvedSupplierConnection | null> {
  const environment = options.environment ?? "production";
  const statuses = options.allowUnverified
    ? ["connected", "pending", "error"]
    : ["connected"];

  if (options.branchId) {
    const branchConnection = await prisma.supplierConnection.findFirst({
      where: {
        organizationId,
        branchId: options.branchId,
        supplierKey,
        environment,
        status: { in: statuses },
      },
      orderBy: [{ updatedAt: "desc" }],
    });
    if (branchConnection) {
      return {
        connection: branchConnection,
        credentials: await decryptConnectionCredentials(branchConnection),
        source: "branch",
      };
    }
  }

  const orgDefault = await prisma.supplierConnection.findFirst({
    where: {
      organizationId,
      branchId: null,
      supplierKey,
      environment,
      isDefault: true,
      status: { in: statuses },
    },
    orderBy: [{ updatedAt: "desc" }],
  });
  if (orgDefault) {
    return {
      connection: orgDefault,
      credentials: await decryptConnectionCredentials(orgDefault),
      source: "default",
    };
  }

  const orgConnection = await prisma.supplierConnection.findFirst({
    where: {
      organizationId,
      branchId: null,
      supplierKey,
      environment,
      status: { in: statuses },
    },
    orderBy: [{ priority: "asc" }, { updatedAt: "desc" }],
  });
  if (orgConnection) {
    return {
      connection: orgConnection,
      credentials: await decryptConnectionCredentials(orgConnection),
      source: "organization",
    };
  }

  return null;
}

/** Credentials for a supplier, or a clear error. Never returns a fake result. */
export async function getSupplierCredentials(
  organizationId: string,
  supplierKey: string,
  options: { branchId?: string | null; environment?: SupplierEnvironment } = {},
): Promise<SupplierCredentials> {
  const resolved = await resolveSupplierConnection(organizationId, supplierKey, options);
  if (!resolved) throw new SupplierCredentialsMissingError(supplierKey);
  return resolved.credentials;
}

// ─── Rotation ────────────────────────────────────────────────────────────────

/**
 * Creates a new DEK version and re-encrypts every stored connection for the
 * organisation. Old versions are retired, not deleted, so an interrupted
 * rotation can still be completed by running it again.
 */
export async function rotateOrganizationKey(organizationId: string): Promise<{
  version: number;
  rotated: number;
}> {
  const keys = await prisma.credentialKey.findMany({
    where: { organizationId },
    orderBy: { version: "desc" },
  });
  const nextVersion = (keys[0]?.version ?? 0) + 1;
  const dek = crypto.randomBytes(KEY_BYTES);

  await prisma.credentialKey.create({
    data: {
      organizationId,
      version: nextVersion,
      wrappedDek: encryptWithKey(masterKey(), dek.toString("base64"), keyAad(organizationId, nextVersion)),
    },
  });

  const connections = await prisma.supplierConnection.findMany({
    where: { organizationId, credentialsEnc: { not: "" } },
  });

  let rotated = 0;
  for (const connection of connections) {
    const plaintext = await decryptConnectionCredentials(connection);
    const credentialsEnc = encryptWithKey(
      dek,
      JSON.stringify(plaintext),
      credentialAad(organizationId, connection.supplierKey, nextVersion),
    );
    await prisma.supplierConnection.update({
      where: { id: connection.id },
      data: { credentialsEnc, keyVersion: nextVersion },
    });
    rotated += 1;
  }

  await prisma.credentialKey.updateMany({
    where: { organizationId, retiredAt: null, version: { not: nextVersion } },
    data: { retiredAt: new Date() },
  });

  return { version: nextVersion, rotated };
}

// ─── Response masking ────────────────────────────────────────────────────────

/**
 * Masks the values the supplier definition marks as secret (`apiKey`,
 * `password`, `secret`…). Non-secret fields such as agency code stay readable
 * so the form can render them.
 */
export function maskCredentials(
  credentials: SupplierCredentials,
  secretKeys: string[],
): SupplierCredentials {
  const out: SupplierCredentials = { ...credentials };
  for (const key of secretKeys) {
    if (out[key]) out[key] = maskValue(out[key]);
  }
  return out;
}

/** True when the browser sent back an untouched mask (or nothing at all). */
export function isMaskedPlaceholder(value: string | undefined): boolean {
  if (value === undefined || value === null) return true;
  const trimmed = String(value).trim();
  return trimmed === "" || trimmed.includes("••••");
}
