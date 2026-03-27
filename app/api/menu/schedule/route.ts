import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { prisma } = await import("@/lib/prisma");
  const days = parseInt(request.nextUrl.searchParams.get("days") ?? "14");
  const startDate = new Date();
  startDate.setHours(0, 0, 0, 0);

  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + days);

  const schedules = await prisma.menuSchedule.findMany({
    where: { date: { gte: startDate, lte: endDate } },
    include: { dish: { select: { name: true, imageUrl: true, price: true } } },
    orderBy: { date: "asc" },
  });
  return NextResponse.json(schedules);
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { prisma } = await import("@/lib/prisma");
  const { dishId, date, published, orderLimit } = await request.json();

  const schedule = await prisma.menuSchedule.upsert({
    where: { dishId_date: { dishId, date: new Date(date) } },
    update: { published: published ?? true, orderLimit },
    create: { dishId, date: new Date(date), published: published ?? true, orderLimit },
  });
  return NextResponse.json(schedule);
}
