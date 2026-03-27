type OrderLike = { createdAt: Date; totalPrice: number };

export type DailySales = { date: string; total: number; count: number };

export function aggregateDailySales(orders: OrderLike[]): DailySales[] {
  const map = new Map<string, { total: number; count: number }>();

  for (const order of orders) {
    const date = new Date(order.createdAt).toISOString().split("T")[0];
    const existing = map.get(date) ?? { total: 0, count: 0 };
    existing.total += Number(order.totalPrice);
    existing.count += 1;
    map.set(date, existing);
  }

  return Array.from(map.entries())
    .map(([date, data]) => ({ date, ...data }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function formatCsvRow(values: (string | number)[]): string {
  return values
    .map((v) => {
      const str = String(v);
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    })
    .join(",");
}

export async function getSalesData(days = 30) {
  const { prisma } = await import("@/lib/prisma");
  const since = new Date();
  since.setDate(since.getDate() - days);

  const orders = await prisma.order.findMany({
    where: { createdAt: { gte: since }, paymentStatus: "VERIFIED" },
    select: { createdAt: true, totalPrice: true },
    orderBy: { createdAt: "asc" },
  });

  return aggregateDailySales(
    orders.map((o) => ({ createdAt: o.createdAt, totalPrice: Number(o.totalPrice) })),
  );
}

export async function getTopDishes(limit = 5) {
  const { prisma } = await import("@/lib/prisma");
  const items = await prisma.orderItem.groupBy({
    by: ["dishId"],
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: "desc" } },
    take: limit,
  });

  const dishIds = items.map((i) => i.dishId);
  const dishes = await prisma.dish.findMany({
    where: { id: { in: dishIds } },
    select: { id: true, name: true },
  });

  const dishMap = new Map(dishes.map((d) => [d.id, d.name]));

  return items.map((i) => ({
    dishId: i.dishId,
    name: dishMap.get(i.dishId) ?? "Unknown",
    totalSold: i._sum.quantity ?? 0,
  }));
}

export async function getRevenueVsCost() {
  const { prisma } = await import("@/lib/prisma");
  const [revenue, expenses] = await Promise.all([
    prisma.order.aggregate({
      _sum: { totalPrice: true },
      where: { paymentStatus: "VERIFIED" },
    }),
    prisma.expense.aggregate({ _sum: { amount: true } }),
  ]);

  return {
    totalRevenue: Number(revenue._sum.totalPrice ?? 0),
    totalExpenses: Number(expenses._sum.amount ?? 0),
    profit: Number(revenue._sum.totalPrice ?? 0) - Number(expenses._sum.amount ?? 0),
  };
}
