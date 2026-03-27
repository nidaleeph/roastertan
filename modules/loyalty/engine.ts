import { LOYALTY_RULES } from "@/lib/constants";

export function shouldAwardFifthOrderDiscount(totalOrders: number): boolean {
  return totalOrders > 0 && totalOrders % LOYALTY_RULES.ORDERS_FOR_DISCOUNT === 0;
}

export function shouldAwardStreakReward(consecutiveDays: number): boolean {
  return consecutiveDays >= LOYALTY_RULES.STREAK_DAYS_FOR_FREE_MEAL;
}

export function isConsecutiveDay(lastDate: Date, currentDate: Date): boolean {
  const last = new Date(lastDate);
  last.setHours(0, 0, 0, 0);
  const current = new Date(currentDate);
  current.setHours(0, 0, 0, 0);
  const diffMs = current.getTime() - last.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays === 1;
}

export function getNextMilestone(totalOrders: number) {
  const nextMilestone = Math.ceil((totalOrders + 1) / LOYALTY_RULES.ORDERS_FOR_DISCOUNT) * LOYALTY_RULES.ORDERS_FOR_DISCOUNT;
  const ordersUntilDiscount = nextMilestone - totalOrders;
  return { nextMilestone, ordersUntilDiscount };
}

export async function getOrCreateLoyalty(userId: string) {
  const { prisma } = await import("@/lib/prisma");
  const existing = await prisma.loyalty.findUnique({ where: { userId } });
  if (existing) return existing;
  return prisma.loyalty.create({ data: { userId } });
}

export async function processOrderCompleted(userId: string) {
  const { prisma } = await import("@/lib/prisma");
  const { createVoucher } = await import("./vouchers");

  const loyalty = await getOrCreateLoyalty(userId);
  const now = new Date();
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);

  // Calculate consecutive days
  let newConsecutiveDays = loyalty.consecutiveDays;
  if (loyalty.lastOrderDate) {
    if (isConsecutiveDay(loyalty.lastOrderDate, now)) {
      newConsecutiveDays += 1;
    } else {
      const lastDate = new Date(loyalty.lastOrderDate);
      lastDate.setHours(0, 0, 0, 0);
      if (lastDate.getTime() !== today.getTime()) {
        // Not same day and not consecutive — reset
        newConsecutiveDays = 1;
      }
      // Same day — don't change
    }
  } else {
    newConsecutiveDays = 1;
  }

  const newTotalOrders = loyalty.totalOrders + 1;
  const newWeeklyOrders = loyalty.weeklyOrders + 1;

  // Update loyalty record
  const updated = await prisma.loyalty.update({
    where: { userId },
    data: {
      totalOrders: newTotalOrders,
      weeklyOrders: newWeeklyOrders,
      consecutiveDays: newConsecutiveDays,
      lastOrderDate: now,
    },
  });

  const rewards: string[] = [];

  // Check 5th order milestone
  if (shouldAwardFifthOrderDiscount(newTotalOrders)) {
    await createVoucher({
      type: "FIFTH_ORDER",
      discountPercent: LOYALTY_RULES.DISCOUNT_PERCENT,
      userId,
      maxUses: 1,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    });
    rewards.push(`${LOYALTY_RULES.DISCOUNT_PERCENT}% discount for your ${newTotalOrders}th order!`);
  }

  // Check streak reward
  if (shouldAwardStreakReward(newConsecutiveDays)) {
    await createVoucher({
      type: "STREAK",
      freeMeal: true,
      userId,
      maxUses: 1,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    });
    rewards.push("Free meal voucher for your 5-day streak!");
    // Reset streak after awarding
    await prisma.loyalty.update({
      where: { userId },
      data: { consecutiveDays: 0 },
    });
  }

  return { loyalty: updated, rewards };
}

export async function processFirstOrderVoucher(userId: string) {
  const { createVoucher } = await import("./vouchers");
  return createVoucher({
    type: "FIRST_ORDER",
    discountPercent: LOYALTY_RULES.FIRST_ORDER_DISCOUNT_PERCENT,
    userId,
    maxUses: 1,
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  });
}

export async function processReferralReward(referrerUserId: string, referredUserId: string) {
  const { createVoucher } = await import("./vouchers");

  // Both parties get a discount voucher
  await Promise.all([
    createVoucher({
      type: "REFERRAL",
      discountPercent: LOYALTY_RULES.REFERRAL_DISCOUNT_PERCENT,
      userId: referrerUserId,
      maxUses: 1,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    }),
    createVoucher({
      type: "REFERRAL",
      discountPercent: LOYALTY_RULES.REFERRAL_DISCOUNT_PERCENT,
      userId: referredUserId,
      maxUses: 1,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    }),
  ]);
}

export async function resetWeeklyLoyalty() {
  const { prisma } = await import("@/lib/prisma");
  await prisma.loyalty.updateMany({
    data: {
      weeklyOrders: 0,
      consecutiveDays: 0,
      weekResetDate: new Date(),
    },
  });
}
