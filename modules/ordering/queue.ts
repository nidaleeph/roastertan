const DEFAULT_PREP_MINUTES = 8;

export function calculateWaitTime(ordersAhead: number, avgPrepMinutes: number): number {
  const avg = avgPrepMinutes > 0 ? avgPrepMinutes : DEFAULT_PREP_MINUTES;
  return ordersAhead * avg;
}

export function getQueuePosition(activeOrders: { id: string; status: string }[], orderId: string): number {
  const preparing = activeOrders.filter((o) => o.status === "PREPARING");
  const index = preparing.findIndex((o) => o.id === orderId);
  return index === -1 ? 0 : index + 1;
}

export async function getOrderQueueInfo(orderId: string) {
  const { prisma } = await import("@/lib/prisma");

  const activeOrders = await prisma.order.findMany({
    where: { status: "PREPARING" },
    select: { id: true, status: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });

  const position = getQueuePosition(activeOrders, orderId);

  // Calculate average prep time from recent completed orders
  const recentCompleted = await prisma.order.findMany({
    where: { status: "COMPLETED" },
    select: { createdAt: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
    take: 20,
  });

  let avgPrepMinutes = 0;
  if (recentCompleted.length > 0) {
    const totalMinutes = recentCompleted.reduce((sum, o) => {
      const diff = (o.updatedAt.getTime() - o.createdAt.getTime()) / (1000 * 60);
      return sum + diff;
    }, 0);
    avgPrepMinutes = Math.round(totalMinutes / recentCompleted.length);
  }

  return {
    position,
    totalInQueue: activeOrders.length,
    estimatedMinutes: calculateWaitTime(position - 1, avgPrepMinutes),
    avgPrepMinutes,
  };
}

export async function getKitchenOrders() {
  const { prisma } = await import("@/lib/prisma");
  return prisma.order.findMany({
    where: { status: { in: ["PREPARING", "READY"] } },
    include: {
      orderItems: { include: { dish: { select: { name: true } } } },
      user: { select: { name: true } },
    },
    orderBy: { createdAt: "asc" },
  });
}
