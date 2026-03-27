import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { getSalesData, getTopDishes, getRevenueVsCost } from "@/modules/analytics/sales";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const days = parseInt(request.nextUrl.searchParams.get("days") ?? "30");
  const [sales, topDishes, revenueCost] = await Promise.all([
    getSalesData(days), getTopDishes(), getRevenueVsCost(),
  ]);
  return NextResponse.json({ sales, topDishes, ...revenueCost });
}
