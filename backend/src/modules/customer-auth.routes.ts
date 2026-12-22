import { Router } from "express";
import { z } from "zod";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma";
import { asyncHandler, ok } from "../lib/http";
import { validate } from "../middlewares/validate";
import { BadRequestError, NotFoundError, UnauthorizedError } from "../lib/errors";
import { env } from "../config/env";

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(120),
});

/** Normalise a phone number to digits only for password comparison. */
function digits(s: string): string {
  return (s || "").replace(/\D/g, "");
}

router.post(
  "/login",
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body as { email: string; password: string };
    const normalizedEmail = email.trim().toLowerCase();
    const enteredDigits = digits(password);

    // A customer is identified by a Lead (or Contact) record carrying their email.
    let record = await prisma.record.findFirst({
      where: { moduleId: "leads", email: { equals: normalizedEmail, mode: "insensitive" }, deletedAt: null },
      orderBy: { createdAt: "desc" },
    });
    if (!record) {
      record = await prisma.record.findFirst({
        where: { moduleId: "customers", email: { equals: normalizedEmail, mode: "insensitive" }, deletedAt: null },
        orderBy: { createdAt: "desc" },
      });
    }
    // Fallback: match by phone if email field is empty but phone matches.
    if (!record) {
      record = await prisma.record.findFirst({
        where: { moduleId: "leads", phone: { contains: enteredDigits.slice(-6) }, deletedAt: null },
        orderBy: { createdAt: "desc" },
      });
    }
    if (!record) throw new NotFoundError("No customer account found for this email. Ask your travel agent to add your email to a lead.");

    const phoneDigits = digits(record.phone ?? "");
    if (phoneDigits.length < 6) {
      throw new UnauthorizedError(
        "No access code is set for this account. Ask your travel agent to add your phone number to your booking.",
      );
    }
    if (enteredDigits !== phoneDigits) {
      throw new UnauthorizedError("Invalid access code. Use the phone number on your booking (digits only).");
    }

    const token = jwt.sign(
      { sub: `customer:${record.id}`, leadId: record.id, org: record.organizationId, email: record.email, phone: record.phone, name: record.name, audience: "customer" },
      env.JWT_ACCESS_SECRET,
      { audience: "customer", expiresIn: "7d" },
    );

    return ok(res, {
      token,
      customer: {
        id: record.id,
        name: record.name || record.email,
        email: record.email,
        phone: record.phone,
        organizationId: record.organizationId,
      },
    });
  }),
);

export default router;
