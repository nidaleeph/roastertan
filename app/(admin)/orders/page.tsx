"use client";

import { useState, useEffect } from "react";
import { usePusherChannel } from "@/modules/notifications/use-pusher";
import { OrderTable } from "@/components/admin/order-table";
import { Skeleton } from "@/components/ui/skeleton";
import toast from "react-hot-toast";

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  totalPrice: number | string;
  createdAt: string;
  orderItems: { quantity: number; dish: { name: string } }[];
  user: { name: string; email: string };
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/orders?admin=true")
      .then((res) => res.json())
      .then((data) => setOrders(data))
      .catch(() => toast.error("Failed to load orders"))
      .finally(() => setLoading(false));
  }, []);

  usePusherChannel("admin-orders", "new-order", (data: { id: string }) => {
    fetch(`/api/orders/${data.id}`)
      .then((res) => res.json())
      .then((order) => {
        setOrders((prev) => [order, ...prev]);
        toast.success(`New order: ${order.orderNumber}`);
      });
  });

  usePusherChannel("admin-orders", "order-updated", (data: { orderId: string; status: string }) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === data.orderId ? { ...o, status: data.status } : o)),
    );
  });

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-heading font-bold text-3xl">Orders</h1>
        <span className="text-sm text-muted">{orders.length} total</span>
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : (
        <OrderTable initialOrders={orders} />
      )}
    </div>
  );
}
