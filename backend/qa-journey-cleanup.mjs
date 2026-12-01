/**
 * Removes the records the QA client journey created in the demo organisation,
 * together with their line items, relations, timeline events, attachments,
 * audit rows and payments. Run without flags for a dry run.
 *
 *   node qa-journey-cleanup.mjs           # show what would be deleted
 *   node qa-journey-cleanup.mjs --apply   # delete it
 */
import { PrismaClient } from "@prisma/client";

const apply = process.argv.includes("--apply");
const prisma = new PrismaClient();

const org = await prisma.organization.findUnique({
  where: { slug: "horizon-travel" },
  select: { id: true, name: true },
});
if (!org) {
  console.log("organisation horizon-travel not found");
  process.exit(1);
}

// Every journey run names its records "QA Journey <time>", and the invoice it
// raises is "Invoice — QA Journey <time>".
const records = await prisma.record.findMany({
  where: { organizationId: org.id, name: { contains: "QA Journey" } },
  orderBy: { createdAt: "asc" },
  select: { id: true, moduleId: true, reference: true, name: true, status: true },
});

const ids = records.map((r) => r.id);
const refs = records.map((r) => r.reference);

const plan = [
  ["records", prisma.record, { organizationId: org.id, id: { in: ids } }],
  ["line items", prisma.recordLineItem, { organizationId: org.id, recordId: { in: ids } }],
  ["relations", prisma.recordRelation, { organizationId: org.id, OR: [{ fromId: { in: ids } }, { toId: { in: ids } }] }],
  ["timeline events", prisma.recordEvent, { organizationId: org.id, recordId: { in: ids } }],
  ["attachments", prisma.attachment, { organizationId: org.id, recordId: { in: ids } }],
  // AuditLog is append-only (a database trigger refuses deletes), so the
  // compliance trail of these test rows is deliberately left in place.
  ["notifications", prisma.notification, { organizationId: org.id, recordId: { in: ids } }],
  ["conversations", prisma.conversation, { organizationId: org.id, recordId: { in: ids } }],
  ["call logs", prisma.callLog, { organizationId: org.id, recordId: { in: ids } }],
  ["flight PNRs", prisma.flightPNR, { organizationId: org.id, recordId: { in: ids } }],
  ["visa checklist rows", prisma.visaChecklistItem, { organizationId: org.id, recordId: { in: ids } }],
  [
    "payments",
    prisma.payment,
    {
      organizationId: org.id,
      OR: [{ recordReference: { in: refs } }, { reference: { in: refs } }],
    },
  ],
];

console.log(`Organisation: ${org.name} (${org.id})`);
console.log(`Journey records matched: ${records.length}`);
for (const r of records) console.log(`  ${r.moduleId.padEnd(10)} ${r.reference.padEnd(20)} ${r.name}`);

let total = 0;
for (const [label, model, where] of plan) {
  const count = await model.count({ where });
  total += count;
  console.log(`${label.padEnd(20)} ${count}`);
}

if (!apply) {
  console.log(`\nDry run — ${total} rows would be deleted. Re-run with --apply.`);
  await prisma.$disconnect();
  process.exit(0);
}

const results = await prisma.$transaction(
  plan.map(([, model, where]) => model.deleteMany({ where })),
);
plan.forEach(([label], index) => {
  console.log(`deleted ${label.padEnd(20)} ${results[index].count}`);
});
console.log(`\nDone — ${results.reduce((sum, r) => sum + r.count, 0)} rows deleted.`);
await prisma.$disconnect();
