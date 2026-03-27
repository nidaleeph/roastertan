type ScheduleLike = {
  orderCount: number;
  orderLimit: number | null;
};

export function isSoldOut(schedule: ScheduleLike): boolean {
  if (schedule.orderLimit === null) return false;
  return schedule.orderCount >= schedule.orderLimit;
}

export function getRemainingCount(schedule: ScheduleLike): number | null {
  if (schedule.orderLimit === null) return null;
  return Math.max(0, schedule.orderLimit - schedule.orderCount);
}

export async function getTodaysMenu() {
  const { prisma } = await import("@/lib/prisma");
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return prisma.menuSchedule.findMany({
    where: { date: today, published: true },
    include: { dish: true },
    orderBy: { dish: { name: "asc" } },
  });
}

export async function getMenuForDate(date: Date) {
  const { prisma } = await import("@/lib/prisma");
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);

  return prisma.menuSchedule.findMany({
    where: { date: target, published: true },
    include: { dish: true },
  });
}
