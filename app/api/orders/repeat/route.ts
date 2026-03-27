import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { getRepeatOrderItems } from "@/modules/ordering/repeat";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { orderId } = await request.json();
  if (!orderId) return NextResponse.json({ error: "orderId required" }, { status: 400 });
  try { return NextResponse.json({ items: await getRepeatOrderItems(orderId, session.user.id) }); }
  catch (error: any) { return NextResponse.json({ error: error.message }, { status: 400 }); }
}
