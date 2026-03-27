import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { isPayMongoEnabled } from "@/modules/payment/payment-gateway";
import { createCheckoutSession } from "@/modules/payment/paymongo";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!isPayMongoEnabled()) {
    return NextResponse.json({ error: "PayMongo is not configured" }, { status: 503 });
  }

  const { orderId, amount, description } = await request.json();
  const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

  try {
    const result = await createCheckoutSession({
      amount,
      description,
      orderId,
      customerEmail: session.user.email,
      successUrl: `${baseUrl}/orders/${orderId}?payment=success`,
      cancelUrl: `${baseUrl}/orders/${orderId}?payment=cancelled`,
    });
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
