import { randomUUID } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, created, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requirePermission } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";

type Tag = { id: string; name: string; type: string; color: string; status: "Active" | "Inactive"; created: string };
const router = Router();
router.use(requireAuth);
const bodySchema = z.object({
  name: z.string().trim().min(1).max(80),
  type: z.enum(["Lead", "Contact", "Company", "Package", "General"]),
  color: z.enum(["blue", "green", "orange", "red", "violet", "gray", "pink"]),
  status: z.enum(["Active", "Inactive"]).default("Active"),
});

// Simple in-memory cache for tag usage — avoids O(n) scan on every request.
// TTL: 60 seconds. Key: organizationId.
const tagUsageCache = new Map<string, { data: Tag[]; expiresAt: number }>();

async function readTags(organizationId: string): Promise<{ settings: Record<string, unknown>; tags: Tag[] }> {
  const org = await prisma.organization.findUnique({ where: { id: organizationId }, select: { settings: true } });
  let settings: Record<string, unknown> = {};
  try { settings = JSON.parse(org?.settings || "{}") as Record<string, unknown>; } catch { settings = {}; }
  const value = settings["crmTags"];
  return { settings, tags: Array.isArray(value) ? value as Tag[] : [] };
}

async function withUsage(organizationId: string, tags: Tag[]): Promise<Tag[]> {
  if (!tags.length) return [];

  // Check cache first
  const now = Date.now();
  const cached = tagUsageCache.get(organizationId);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const records = await prisma.record.findMany({ where: { organizationId, deletedAt: null }, select: { extra: true } });
  const usage = new Map<string, number>();
  for (const record of records) {
    let extra: Record<string, unknown> = {};
    try { extra = JSON.parse(record.extra || "{}") as Record<string, unknown>; } catch { /* legacy invalid custom data */ }
    const names = Array.isArray(extra["tags"]) ? extra["tags"] as unknown[] : [];
    for (const name of names) if (typeof name === "string") usage.set(name.toLocaleLowerCase(), (usage.get(name.toLocaleLowerCase()) ?? 0) + 1);
  }
  const result = tags.map((tag) => ({ ...tag, count: usage.get(tag.name.toLocaleLowerCase()) ?? 0 }));

  // Cache for 60 seconds
  tagUsageCache.set(organizationId, { data: result, expiresAt: now + 60_000 });

  return result;
}

router.get("/", requirePermission("view"), asyncHandler(async (req, res) => {
  const { tags } = await readTags(req.auth!.organizationId);
  return ok(res, await withUsage(req.auth!.organizationId, tags));
}));

router.post("/", requirePermission("edit"), validate(bodySchema), asyncHandler(async (req, res) => {
  const organizationId = req.auth!.organizationId;
  const body = req.body as z.infer<typeof bodySchema>;
  const { settings, tags } = await readTags(organizationId);
  if (tags.some((tag) => tag.name.toLocaleLowerCase() === body.name.toLocaleLowerCase())) {
    return res.status(409).json({ success: false, error: { code: "CONFLICT", message: "A tag with this name already exists" } });
  }
  const tag: Tag = { ...body, id: randomUUID(), created: new Date().toISOString().slice(0, 10) };
  await prisma.organization.update({ where: { id: organizationId }, data: { settings: JSON.stringify({ ...settings, crmTags: [...tags, tag] }) } });
  tagUsageCache.delete(organizationId);
  return created(res, { ...tag, count: 0 });
}));

router.patch("/:id", requirePermission("edit"), validate(bodySchema.partial()), asyncHandler(async (req, res) => {
  const organizationId = req.auth!.organizationId;
  const { settings, tags } = await readTags(organizationId);
  const existing = tags.find((tag) => tag.id === req.params.id);
  if (!existing) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Tag not found" } });
  const body = req.body as Partial<z.infer<typeof bodySchema>>;
  const updated: Tag = { ...existing, ...body };
  const next = tags.map((tag) => tag.id === existing.id ? updated : tag);
  await prisma.organization.update({ where: { id: organizationId }, data: { settings: JSON.stringify({ ...settings, crmTags: next }) } });
  tagUsageCache.delete(organizationId);
  const [result] = await withUsage(organizationId, [updated]);
  return ok(res, result);
}));

router.delete("/:id", requirePermission("delete"), asyncHandler(async (req, res) => {
  const organizationId = req.auth!.organizationId;
  const { settings, tags } = await readTags(organizationId);
  if (!tags.some((tag) => tag.id === req.params.id)) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Tag not found" } });
  await prisma.organization.update({ where: { id: organizationId }, data: { settings: JSON.stringify({ ...settings, crmTags: tags.filter((tag) => tag.id !== req.params.id) }) } });
  tagUsageCache.delete(organizationId);
  return ok(res, { deleted: true });
}));

export default router;
