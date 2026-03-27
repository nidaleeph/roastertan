"use client";

import { useState, useEffect } from "react";
import { KitchenGrid } from "@/components/kitchen/kitchen-grid";
import { usePusherChannel } from "@/modules/notifications/use-pusher";

export default function KitchenPage() {
  const [orders, setOrders] = useState<any[]>([]);

  async function fetchOrders() {
    const res = await fetch("/api/orders?admin=true");
    const data = await res.json();
    setOrders((Array.isArray(data) ? data : []).filter((o: any) => ["PREPARING", "READY"].includes(o.status)));
  }

  useEffect(() => { fetchOrders(); }, []);
  usePusherChannel("admin-orders", "new-order", () => fetchOrders());
  usePusherChannel("admin-orders", "order-updated", () => fetchOrders());

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-heading font-bold text-3xl">Kitchen Display</h1>
        <p className="text-muted">{orders.length} active order{orders.length !== 1 ? "s" : ""}</p>
      </div>
      <KitchenGrid orders={orders} />
    </div>
  );
}
