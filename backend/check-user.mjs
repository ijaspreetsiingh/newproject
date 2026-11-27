import { prisma } from './src/lib/prisma.js';
const u = await prisma.user.findUnique({ where: { email: 'owner@horizontravel.in' } });
console.log(JSON.stringify({ found: !!u, emailVerified: u?.emailVerified, active: u?.active, hasPassword: !!u?.passwordHash, lockedUntil: u?.lockedUntil }));
const org = await prisma.organization.findFirst({ where: { name: { contains: 'Horizon' } } });
console.log('org:', JSON.stringify({ found: !!org, name: org?.name }));
const membership = u ? await prisma.membership.findFirst({ where: { userId: u.id, active: true } }) : null;
console.log('membership:', JSON.stringify({ found: !!membership, roleKey: membership?.roleKey }));
await prisma.$disconnect();
