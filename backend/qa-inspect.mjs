import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const org = await prisma.organization.findUnique({
  where: { slug: "horizon-travel" },
  select: { id: true, name: true, slug: true },
});
if (!org) {
  console.log("org not found");
  process.exit(1);
}
console.log("ORG", org.id, org.name, org.slug);

const records = await prisma.record.findMany({
  where: {
    organizationId: org.id,
    moduleId: { in: ["leads", "quotations", "bookings", "finance", "vouchers"] },
  },
  orderBy: { createdAt: "desc" },
  take: 30,
  select: {
    id: true,
    moduleId: true,
    reference: true,
    name: true,
    status: true,
    amount: true,
    createdAt: true,
    deletedAt: true,
  },
});

for (const r of records) {
  const [items, events] = await Promise.all([
    prisma.recordLineItem.count({ where: { organizationId: org.id, recordId: r.id } }),
    prisma.recordEvent.count({ where: { organizationId: org.id, recordId: r.id } }),
  ]);
  const rels = await prisma.recordRelation.count({
    where: { organizationId: org.id, OR: [{ fromId: r.id }, { toId: r.id }] },
  });
  console.log(
    [
      r.moduleId,
      r.reference,
      r.status,
      `amt=${r.amount}`,
      `items=${items}`,
      `rels=${rels}`,
      `events=${events}`,
      r.deletedAt ? "DELETED" : "live",
      r.createdAt.toISOString(),
      r.name,
      r.id,
    ].join(" | "),
  );
}

const payments = await prisma.payment.findMany({
  where: { organizationId: org.id },
  orderBy: { createdAt: "desc" },
  take: 20,
  select: {
    id: true,
    moduleId: true,
    recordReference: true,
    receiptNo: true,
    amount: true,
    status: true,
    createdAt: true,
  },
});
console.log("\nPAYMENTS", payments.length);
for (const p of payments) {
  console.log(
    [p.moduleId, p.recordReference, p.receiptNo, `amt=${p.amount}`, p.status, p.createdAt.toISOString(), p.id].join(" | "),
  );
}

const relations = await prisma.recordRelation.findMany({
  where: { organizationId: org.id },
  orderBy: { createdAt: "desc" },
  take: 20,
  select: { id: true, kind: true, fromId: true, toId: true },
});
console.log("\nRELATIONS", relations.length);
for (const rel of relations) console.log([rel.kind, rel.fromId, rel.toId].join(" | "));

await prisma.$disconnect();
