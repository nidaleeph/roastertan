const PAYMONGO_BASE = "https://api.paymongo.com/v1";

function getAuthHeader(): string {
  const key = process.env.PAYMONGO_SECRET_KEY;
  if (!key) throw new Error("PayMongo is not configured");
  return `Basic ${Buffer.from(key + ":").toString("base64")}`;
}

export async function createCheckoutSession(data: {
  amount: number;
  description: string;
  orderId: string;
  customerEmail: string;
  successUrl: string;
  cancelUrl: string;
  paymentMethods?: string[];
}) {
  const response = await fetch(`${PAYMONGO_BASE}/checkout_sessions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: getAuthHeader(),
    },
    body: JSON.stringify({
      data: {
        attributes: {
          send_email_receipt: true,
          show_description: true,
          show_line_items: true,
          description: data.description,
          line_items: [
            {
              currency: "PHP",
              amount: Math.round(data.amount * 100), // PayMongo uses cents
              name: data.description,
              quantity: 1,
            },
          ],
          payment_method_types: data.paymentMethods ?? ["gcash", "grab_pay", "paymaya", "card"],
          success_url: data.successUrl,
          cancel_url: data.cancelUrl,
          metadata: { orderId: data.orderId },
        },
      },
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.errors?.[0]?.detail ?? "PayMongo checkout creation failed");
  }

  const result = await response.json();
  return {
    checkoutUrl: result.data.attributes.checkout_url,
    sessionId: result.data.id,
  };
}

export async function verifyWebhookSignature(
  payload: string,
  signature: string,
): Promise<boolean> {
  const webhookSecret = process.env.PAYMONGO_WEBHOOK_SECRET;
  if (!webhookSecret) return false;

  const crypto = await import("crypto");
  const hmac = crypto.createHmac("sha256", webhookSecret);
  hmac.update(payload);
  const computed = hmac.digest("hex");

  return computed === signature;
}
