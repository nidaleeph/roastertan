import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { getOrderQueueInfo } from "@/modules/ordering/queue";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const orderId = request.nextUrl.searchParams.get("orderId");
  if (!orderId) return NextResponse.json({ error: "orderId required" }, { status: 400 });
  const info = await getOrderQueueInfo(orderId);
  return NextResponse.json(info);
}
