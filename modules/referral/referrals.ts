export function isValidReferralCode(code: string): boolean { return code.trim().length > 0; }

export async function validateAndGetReferrer(referralCode: string) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.user.findUnique({ where: { referralCode }, select: { id: true, name: true, referralCode: true } });
}

export async function trackReferral(referrerUserId: string, referredUserId: string) {
  const { prisma } = await import("@/lib/prisma");
  if (referrerUserId === referredUserId) throw new Error("Cannot refer yourself");
  const existing = await prisma.referral.findUnique({ where: { referrerUserId_referredUserId: { referrerUserId, referredUserId } } });
  if (existing) return existing;
  return prisma.referral.create({ data: { referrerUserId, referredUserId } });
}

export async function completeReferral(referredUserId: string) {
  const { prisma } = await import("@/lib/prisma");
  const referral = await prisma.referral.findFirst({ where: { referredUserId, completed: false } });
  if (!referral) return null;
  return prisma.referral.update({ where: { id: referral.id }, data: { completed: true } });
}

export async function getReferralStats(userId: string) {
  const { prisma } = await import("@/lib/prisma");
  const [total, completed] = await Promise.all([
    prisma.referral.count({ where: { referrerUserId: userId } }),
    prisma.referral.count({ where: { referrerUserId: userId, completed: true } }),
  ]);
  return { total, completed };
}
