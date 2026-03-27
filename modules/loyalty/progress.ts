import { getNextMilestone } from "./engine";

export async function getLoyaltyProgress(userId: string) {
  const { prisma } = await import("@/lib/prisma");

  const loyalty = await prisma.loyalty.findUnique({ where: { userId } });

  if (!loyalty) {
    return {
      totalOrders: 0,
      weeklyOrders: 0,
      consecutiveDays: 0,
      freeMealsClaimed: 0,
      nextMilestone: 5,
      ordersUntilDiscount: 5,
      streakProgress: 0,
      streakTarget: 5,
    };
  }

  const milestone = getNextMilestone(loyalty.totalOrders);

  return {
    totalOrders: loyalty.totalOrders,
    weeklyOrders: loyalty.weeklyOrders,
    consecutiveDays: loyalty.consecutiveDays,
    freeMealsClaimed: loyalty.freeMealsClaimed,
    nextMilestone: milestone.nextMilestone,
    ordersUntilDiscount: milestone.ordersUntilDiscount,
    streakProgress: loyalty.consecutiveDays,
    streakTarget: 5,
  };
}
