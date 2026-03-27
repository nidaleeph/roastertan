import type { Metadata } from "next";
import Link from "next/link";
import { requireAuth } from "@/modules/auth/helpers";
import { getOrdersByUserId } from "@/modules/ordering/orders";
import { OrderCard } from "@/components/orders/order-card";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "My Orders" };

const TERMINAL_STATUSES = ["COMPLETED", "CANCELLED"];

export default async function DashboardPage() {
  const user = await requireAuth();
  const orders = await getOrdersByUserId(user.id);

  const activeOrders = orders.filter((o) => !TERMINAL_STATUSES.includes(o.status));
  const pastOrders = orders.filter((o) => TERMINAL_STATUSES.includes(o.status));

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="font-heading font-bold text-3xl mb-8">My Orders</h1>

      {/* Active Orders */}
      <section className="mb-10">
        <h2 className="font-heading font-semibold text-xl mb-4">Active Orders</h2>
        {activeOrders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center">
            <p className="text-muted mb-4">No active orders right now.</p>
            <Link href="/menu">
              <Button variant="outline" size="sm">Browse Menu</Button>
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {activeOrders.map((order) => (
              <OrderCard
                key={order.id}
                order={{
                  ...order,
                  totalPrice: Number(order.totalPrice),
                  createdAt: order.createdAt,
                  orderItems: order.orderItems.map((oi) => ({
                    quantity: oi.quantity,
                    dish: { name: oi.dish.name },
                  })),
                }}
              />
            ))}
          </div>
        )}
      </section>

      {/* Past Orders */}
      {pastOrders.length > 0 && (
        <section>
          <h2 className="font-heading font-semibold text-xl mb-4">Past Orders</h2>
          <div className="flex flex-col gap-3">
            {pastOrders.map((order) => (
              <OrderCard
                key={order.id}
                order={{
                  ...order,
                  totalPrice: Number(order.totalPrice),
                  createdAt: order.createdAt,
                  orderItems: order.orderItems.map((oi) => ({
                    quantity: oi.quantity,
                    dish: { name: oi.dish.name },
                  })),
                }}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
