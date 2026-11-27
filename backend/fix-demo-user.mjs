/**
 * Quick fix: activate demo user, verify email, and create missing membership.
 */
import { prisma } from './src/lib/prisma.js';

const EMAIL = 'owner@horizontravel.in';

// 1. Activate and verify the user
const user = await prisma.user.update({
  where: { email: EMAIL },
  data: { active: true, emailVerified: true, loginAttempts: 0, lockedUntil: null },
});
console.log('✓ User activated + email verified:', user.email);

// 2. Find the org
const org = await prisma.organization.findFirst({
  where: { name: { contains: 'Horizon' } },
});
if (!org) { console.error('✖ Org not found'); process.exit(1); }
console.log('✓ Org found:', org.name, org.id);

// 3. Check if membership already exists (active or inactive)
const existing = await prisma.membership.findFirst({
  where: { userId: user.id, organizationId: org.id },
});

if (existing) {
  // Reactivate it
  await prisma.membership.update({
    where: { id: existing.id },
    data: { active: true, roleKey: 'company_admin' },
  });
  console.log('✓ Existing membership reactivated');
} else {
  // Find the HQ branch
  const branch = await prisma.branch.findFirst({
    where: { organizationId: org.id },
    orderBy: { createdAt: 'asc' },
  });

  await prisma.membership.create({
    data: {
      userId: user.id,
      organizationId: org.id,
      roleKey: 'company_admin',
      branchId: branch?.id ?? null,
      active: true,
    },
  });
  console.log('✓ New membership created with role: company_admin');
}

// 4. Verify everything
const check = await prisma.user.findUnique({
  where: { email: EMAIL },
  include: { memberships: { where: { active: true } } },
});
console.log('\n--- Final state ---');
console.log('active:', check.active);
console.log('emailVerified:', check.emailVerified);
console.log('memberships:', check.memberships.length);
console.log('role:', check.memberships[0]?.roleKey);
console.log('\n✅ Done! Login with:');
console.log('   Email:    owner@horizontravel.in');
console.log('   Password: Traveldesk@123');

await prisma.$disconnect();
