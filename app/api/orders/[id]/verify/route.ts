import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { verifyPayment, updateOrderStatus } from "@/modules/ordering/orders";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    await verifyPayment(id);
    const order = await updateOrderStatus(id, "PREPARING");
    return NextResponse.json(order);
  } catch (error: any) {
    return NextResponse.json({ error: error.message ?? "Failed to verify payment" }, { status: 400 });
  }
}
