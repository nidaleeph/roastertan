export async function getAvailableDatesForAdvanceOrder(daysAhead = 7) {
  const { prisma } = await import("@/lib/prisma");
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const futureDate = new Date(today);
  futureDate.setDate(futureDate.getDate() + daysAhead);

  const schedules = await prisma.menuSchedule.findMany({
    where: {
      date: { gt: today, lte: futureDate },
      published: true,
    },
    select: { date: true },
    distinct: ["date"],
    orderBy: { date: "asc" },
  });

  return schedules.map((s) => s.date);
}
