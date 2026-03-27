import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { createOrder, getAllOrders } from "@/modules/ordering/orders";
import { validateOrderItems, validatePickupTime } from "@/modules/ordering/validation";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;

  if (searchParams.get("admin") === "true" && isAdmin(session)) {
    const orders = await getAllOrders();
    return NextResponse.json(orders);
  }

  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { items, paymentMethod, pickupTime, screenshotUrl } = body;

  const itemsValidation = validateOrderItems(items ?? []);
  if (!itemsValidation.valid) {
    return NextResponse.json({ error: itemsValidation.error }, { status: 400 });
  }

  const timeValidation = validatePickupTime(new Date(pickupTime));
  if (!timeValidation.valid) {
    return NextResponse.json({ error: timeValidation.error }, { status: 400 });
  }

  if (!["GCASH", "CASH_ON_PICKUP"].includes(paymentMethod)) {
    return NextResponse.json({ error: "Invalid payment method" }, { status: 400 });
  }

  try {
    const order = await createOrder({
      userId: session.user.id,
      items,
      paymentMethod,
      pickupTime: new Date(pickupTime),
      screenshotUrl,
    });
    return NextResponse.json(order, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message ?? "Failed to create order" }, { status: 500 });
  }
}
