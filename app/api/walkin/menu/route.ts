import { NextResponse } from "next/server";

export async function GET() {
  const { prisma } = await import("@/lib/prisma");
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const menu = await prisma.menuSchedule.findMany({
    where: { date: today, published: true },
    include: { dish: true },
    orderBy: { dish: { name: "asc" } },
  });

  const config = await prisma.businessConfig.findFirst();

  return NextResponse.json({
    dishes: menu.map((m) => ({
      id: m.dish.id,
      name: m.dish.name,
      description: m.dish.description,
      imageUrl: m.dish.imageUrl,
      price: Number(m.dish.price),
      tags: m.dish.tags,
      available: m.dish.available,
      soldOut: m.orderLimit !== null && m.orderCount >= m.orderLimit,
      remaining: m.orderLimit !== null ? Math.max(0, m.orderLimit - m.orderCount) : null,
    })),
    businessName: config?.businessName ?? "Roaster Tan",
    open: config ? !config.maintenanceMode : true,
  });
}
