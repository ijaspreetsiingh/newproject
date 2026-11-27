import { prisma } from './src/lib/prisma.js';
const orgs = await prisma.organization.findMany({ select: { id: true, name: true } });
for (const o of orgs) {
  const sub = await prisma.subscription.findUnique({ where: { organizationId: o.id } });
  console.log(o.id, o.name, 'sub:', !!sub, sub?.planKey);
}
await prisma.$disconnect();