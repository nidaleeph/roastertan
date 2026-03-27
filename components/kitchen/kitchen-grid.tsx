"use client";

import { KitchenOrderCard } from "./kitchen-order-card";

type Props = { orders: any[] };

export function KitchenGrid({ orders }: Props) {
  if (orders.length === 0) {
    return <div className="text-center py-16 text-muted text-2xl">🍳 No active orders — kitchen is clear!</div>;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {orders.map((order) => <KitchenOrderCard key={order.id} order={order} />)}
    </div>
  );
}
