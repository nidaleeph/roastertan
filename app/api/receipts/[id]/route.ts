import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { prisma } = await import("@/lib/prisma");

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, email: true, phone: true } },
      orderItems: { include: { dish: { select: { name: true } } } },
    },
  });

  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (!isAdmin(session) && order.userId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Generate simple HTML receipt as PDF-ready content
  const items = order.orderItems.map((i) => ({
    name: i.dish.name,
    qty: i.quantity,
    price: Number(i.unitPrice),
    total: Number(i.unitPrice) * i.quantity,
  }));

  const html = `
    <!DOCTYPE html>
    <html>
    <head><style>
      body { font-family: Arial, sans-serif; max-width: 400px; margin: 0 auto; padding: 20px; }
      h1 { text-align: center; color: #FF6B35; font-size: 24px; }
      .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #FFE0CC; padding-bottom: 16px; }
      .info { font-size: 12px; color: #666; margin: 4px 0; }
      table { width: 100%; border-collapse: collapse; margin: 16px 0; }
      th { text-align: left; border-bottom: 1px solid #ddd; padding: 8px 4px; font-size: 12px; color: #888; }
      td { padding: 8px 4px; font-size: 14px; }
      .total-row { border-top: 2px solid #FF6B35; font-weight: bold; font-size: 16px; }
      .total-row td:last-child { color: #FF6B35; }
      .footer { text-align: center; font-size: 11px; color: #888; margin-top: 24px; border-top: 1px solid #ddd; padding-top: 12px; }
    </style></head>
    <body>
      <div class="header">
        <h1>Roaster Tan</h1>
        <p class="info">Order Receipt</p>
      </div>
      <p class="info"><strong>Order:</strong> ${order.orderNumber}</p>
      <p class="info"><strong>Customer:</strong> ${order.user.name}</p>
      <p class="info"><strong>Date:</strong> ${order.createdAt.toLocaleDateString("en-PH")}</p>
      <p class="info"><strong>Payment:</strong> ${order.paymentMethod === "GCASH" ? "GCash" : "Cash on Pickup"}</p>
      <table>
        <thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead>
        <tbody>
          ${items.map((i) => `<tr><td>${i.name}</td><td>${i.qty}</td><td>&#8369;${i.price.toFixed(2)}</td><td>&#8369;${i.total.toFixed(2)}</td></tr>`).join("")}
        </tbody>
      </table>
      ${order.discountApplied ? `<p class="info"><strong>Discount:</strong> -&#8369;${Number(order.discountApplied).toFixed(2)}</p>` : ""}
      <table><tbody><tr class="total-row"><td>Total</td><td></td><td></td><td>&#8369;${Number(order.totalPrice).toFixed(2)}</td></tr></tbody></table>
      <div class="footer">
        <p>Thank you for ordering at Roaster Tan!</p>
        <p>Fresh Filipino Bowls &mdash; Monday to Saturday</p>
      </div>
    </body>
    </html>
  `;

  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html",
      "Content-Disposition": `inline; filename="receipt-${order.orderNumber}.html"`,
    },
  });
}
