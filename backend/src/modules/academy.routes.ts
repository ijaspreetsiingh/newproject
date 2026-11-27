import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { asyncHandler, created, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireRole } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { NotFoundError } from "../lib/errors";
import { parseJson, stringifyJson } from "../lib/utils";

const router = Router();
router.use(requireAuth);

/**
 * Trevion Academy — the in-product training library.
 *
 * Courses with `organizationId = null` are platform content every tenant sees;
 * a company can add its own induction videos beside them. Progress is per user
 * and per course, so the "Your progress" rail is real rather than a demo number.
 */

const courseSchema = z.object({
  title: z.string().min(2).max(160),
  description: z.string().max(2000).optional(),
  category: z.string().max(60).optional(),
  durationMinutes: z.coerce.number().int().min(1).max(600).optional(),
  videoUrl: z.string().max(500).optional(),
  thumbnailUrl: z.string().max(500).optional(),
  chapters: z.array(z.string().max(200)).max(50).optional(),
  order: z.coerce.number().int().min(0).max(10000).optional(),
  isActive: z.boolean().optional(),
});

const progressSchema = z.object({
  percent: z.coerce.number().int().min(0).max(100),
});

const dto = (
  course: {
    id: string;
    organizationId: string | null;
    title: string;
    description: string;
    category: string;
    durationMinutes: number;
    videoUrl: string;
    thumbnailUrl: string;
    chapters: string;
    order: number;
    isActive: boolean;
  },
  percent = 0,
) => ({
  id: course.id,
  title: course.title,
  description: course.description,
  category: course.category,
  duration: `${course.durationMinutes} min`,
  durationMinutes: course.durationMinutes,
  videoUrl: course.videoUrl,
  thumbnailUrl: course.thumbnailUrl,
  chapters: parseJson<string[]>(course.chapters, []),
  order: course.order,
  isActive: course.isActive,
  isPlatform: course.organizationId === null,
  progress: percent,
});

/** Course library with the caller's progress merged in. */
router.get(
  "/courses",
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const { category, active } = req.query as Record<string, string | undefined>;

    const where: Prisma.AcademyCourseWhereInput = {
      OR: [{ organizationId }, { organizationId: null }],
      ...(category ? { category } : {}),
      ...(active === "false" ? {} : { isActive: true }),
    };

    const [courses, progress] = await Promise.all([
      prisma.academyCourse.findMany({ where, orderBy: [{ order: "asc" }, { createdAt: "asc" }] }),
      prisma.academyProgress.findMany({
        where: { organizationId, userId: req.auth!.userId },
        select: { courseId: true, percent: true },
      }),
    ]);

    const percentBy = new Map(progress.map((row) => [row.courseId, row.percent]));
    const items = courses.map((course) => dto(course, percentBy.get(course.id) ?? 0));

    const completed = items.filter((item) => item.progress >= 100).length;
    return ok(res, {
      items,
      categories: [...new Set(items.map((item) => item.category))].sort(),
      summary: {
        total: items.length,
        completed,
        inProgress: items.filter((item) => item.progress > 0 && item.progress < 100).length,
        percent: items.length > 0 ? Math.round((completed / items.length) * 100) : 0,
      },
    });
  }),
);

router.get(
  "/courses/:id",
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const course = await prisma.academyCourse.findFirst({
      where: { id: req.params.id, OR: [{ organizationId }, { organizationId: null }] },
    });
    if (!course) throw new NotFoundError("Course");
    const progress = await prisma.academyProgress.findUnique({
      where: { userId_courseId: { userId: req.auth!.userId, courseId: course.id } },
    });
    return ok(res, dto(course, progress?.percent ?? 0));
  }),
);

router.post(
  "/courses",
  requireRole("company_admin"),
  validate(courseSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof courseSchema>;
    const course = await prisma.academyCourse.create({
      data: {
        organizationId: req.auth!.organizationId,
        title: body.title,
        description: body.description ?? "",
        category: body.category ?? "General",
        durationMinutes: body.durationMinutes ?? 5,
        videoUrl: body.videoUrl ?? "",
        thumbnailUrl: body.thumbnailUrl ?? "",
        chapters: stringifyJson(body.chapters ?? []),
        order: body.order ?? 0,
        isActive: body.isActive ?? true,
      },
    });
    return created(res, dto(course));
  }),
);

router.patch(
  "/courses/:id",
  requireRole("company_admin"),
  validate(courseSchema.partial()),
  asyncHandler(async (req, res) => {
    const existing = await prisma.academyCourse.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!existing) throw new NotFoundError("Course");

    const body = req.body as Partial<z.infer<typeof courseSchema>>;
    const course = await prisma.academyCourse.update({
      where: { id: existing.id },
      data: {
        title: body.title,
        description: body.description,
        category: body.category,
        durationMinutes: body.durationMinutes,
        videoUrl: body.videoUrl,
        thumbnailUrl: body.thumbnailUrl,
        chapters: body.chapters === undefined ? undefined : stringifyJson(body.chapters),
        order: body.order,
        isActive: body.isActive,
      },
    });
    return ok(res, dto(course));
  }),
);

router.delete(
  "/courses/:id",
  requireRole("company_admin"),
  asyncHandler(async (req, res) => {
    const existing = await prisma.academyCourse.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!existing) throw new NotFoundError("Course");
    await prisma.academyCourse.delete({ where: { id: existing.id } });
    return ok(res, { deleted: true });
  }),
);

/** Saves the caller's watch progress (fired by the player every few minutes). */
router.put(
  "/progress/:courseId",
  validate(progressSchema),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const { percent } = req.body as z.infer<typeof progressSchema>;
    const course = await prisma.academyCourse.findFirst({
      where: { id: req.params.courseId, OR: [{ organizationId }, { organizationId: null }] },
      select: { id: true },
    });
    if (!course) throw new NotFoundError("Course");

    const progress = await prisma.academyProgress.upsert({
      where: { userId_courseId: { userId: req.auth!.userId, courseId: course.id } },
      create: {
        organizationId,
        userId: req.auth!.userId,
        courseId: course.id,
        percent,
        completedAt: percent >= 100 ? new Date() : null,
      },
      update: {
        percent,
        completedAt: percent >= 100 ? new Date() : null,
      },
    });
    return ok(res, { courseId: progress.courseId, percent: progress.percent });
  }),
);

/** My progress rail on the academy home. */
router.get(
  "/progress",
  asyncHandler(async (req, res) => {
    const rows = await prisma.academyProgress.findMany({
      where: { organizationId: req.auth!.organizationId, userId: req.auth!.userId },
      orderBy: { updatedAt: "desc" },
    });
    return ok(
      res,
      rows.map((row) => ({
        courseId: row.courseId,
        percent: row.percent,
        completedAt: row.completedAt?.toISOString() ?? null,
        updatedAt: row.updatedAt.toISOString(),
      })),
    );
  }),
);

export default router;
