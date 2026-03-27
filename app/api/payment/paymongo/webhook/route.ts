import { NextRequest, NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/modules/payment/paymongo";

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get("paymongo-signature") ?? "";

  const valid = await verifyWebhookSignature(body, signature);
  if (!valid) return NextResponse.json({ error: "Invalid signature" }, { status: 401 });

  const event = JSON.parse(body);
  const eventType = event.data?.attributes?.type;

  if (eventType === "checkout_session.payment.paid") {
    const metadata = event.data?.attributes?.data?.attributes?.metadata;
    const orderId = metadata?.orderId;

    if (orderId) {
      const { verifyPayment, updateOrderStatus } = await import("@/modules/ordering/orders");
      await verifyPayment(orderId);
      await updateOrderStatus(orderId, "PREPARING");
    }
  }

  return NextResponse.json({ received: true });
}
