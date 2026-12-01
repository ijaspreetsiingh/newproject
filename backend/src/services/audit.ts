import type { Request } from "express";
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import type { Tx } from "../lib/prisma";
import { stringifyJson } from "../lib/utils";

export type AuditAction =
  | "Created"
  | "Updated"
  | "Deleted"
  | "Restored"
  | "Login"
  | "Logout"
  | "Export"
  | "Approved"
  | "Assigned"
  | "Connected"
  | "Disconnected"
  | "WorkflowRun"
  | "MessageSent"
  | "ReminderSent"
  | "Sent"
  | "PNRCreated"
  | "PNRTicketed"
  | "PNRVoided"
  | "PNRRefunded"
  | "PNRExpired"
  | "PaymentReconciled"
  | (string & Record<never, never>); // allow arbitrary strings while keeping autocomplete

type AuditInput = {
  organizationId: string;
  action: AuditAction;
  moduleId?: string;
  recordId?: string;
  label?: string;
  actorId?: string | null;
  actorName?: string;
  meta?: Record<string, unknown>;
  req?: Request;
  /**
   * When supplied, the audit row is written in the same transaction as the
   * business write. A conversion either commits its trail or nothing at all.
   */
  tx?: Tx;
};

/** Writes an immutable audit trail entry. Never throws into the caller. */
export async function recordAudit(input: AuditInput): Promise<void> {
  try {
    const db = input.tx ?? prisma;
    await db.auditLog.create({
      data: {
        organizationId: input.organizationId,
        action: input.action,
        moduleId: input.moduleId ?? "",
        recordId: input.recordId ?? "",
        label: input.label ?? "",
        actorId: input.actorId ?? input.req?.auth?.userId ?? null,
        actorName: input.actorName ?? input.req?.auth?.name ?? "System",
        meta: stringifyJson(input.meta ?? {}),
        ip: input.req?.ip,
        userAgent: input.req?.header("user-agent"),
      },
    });
  } catch {
    // Audit failures must never break the request path.
  }
}
