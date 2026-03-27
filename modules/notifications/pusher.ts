import Pusher from "pusher";

let pusherInstance: Pusher | null = null;

export function getPusher(): Pusher {
  if (!pusherInstance) {
    pusherInstance = new Pusher({
      appId: process.env.PUSHER_APP_ID!,
      key: process.env.PUSHER_KEY!,
      secret: process.env.PUSHER_SECRET!,
      cluster: process.env.PUSHER_CLUSTER!,
      useTLS: true,
    });
  }
  return pusherInstance;
}

export async function triggerOrderUpdate(
  orderId: string,
  status: string,
): Promise<void> {
  const pusher = getPusher();
  await pusher.trigger(`order-${orderId}`, "status-update", { status });
  await pusher.trigger("admin-orders", "order-updated", { orderId, status });
}

export async function triggerNewOrder(orderData: {
  id: string;
  orderNumber: string;
  totalPrice: number;
}): Promise<void> {
  const pusher = getPusher();
  await pusher.trigger("admin-orders", "new-order", orderData);
}
