"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { OrderStatusBadge } from "@/components/orders/order-status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";
import { getNextStatuses } from "@/modules/payment/verification";

type OrderItem = {
  quantity: number;
  dish: { name: string };
};

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  totalPrice: number | string;
  createdAt: string | Date;
  orderItems: OrderItem[];
  user: { name: string; email: string };
};

type OrderTableProps = {
  initialOrders: Order[];
};

export function OrderTable({ initialOrders }: OrderTableProps) {
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [loading, setLoading] = useState<Record<string, boolean>>({});

  function setOrderLoading(id: string, val: boolean) {
    setLoading((prev) => ({ ...prev, [id]: val }));
  }

  async function handleStatusChange(orderId: string, newStatus: string) {
    setOrderLoading(orderId, true);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to update status");
      }
      const updated = await res.json();
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: updated.status } : o)));
      toast.success(`Order ${newStatus.toLowerCase()}`);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setOrderLoading(orderId, false);
    }
  }

  async function handleVerifyPayment(orderId: string) {
    setOrderLoading(orderId, true);
    try {
      const res = await fetch(`/api/orders/${orderId}/verify`, {
        method: "POST",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to verify payment");
      }
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, paymentStatus: "VERIFIED" } : o)),
      );
      toast.success("Payment verified");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setOrderLoading(orderId, false);
    }
  }

  // Allow external updates (from Pusher)
  return (
    <div className="overflow-x-auto rounded-2xl border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-surface-hover">
            <th className="text-left px-4 py-3 font-semibold text-muted">Order</th>
            <th className="text-left px-4 py-3 font-semibold text-muted">Customer</th>
            <th className="text-left px-4 py-3 font-semibold text-muted">Items</th>
            <th className="text-left px-4 py-3 font-semibold text-muted">Total</th>
            <th className="text-left px-4 py-3 font-semibold text-muted">Payment</th>
            <th className="text-left px-4 py-3 font-semibold text-muted">Status</th>
            <th className="text-left px-4 py-3 font-semibold text-muted">Actions</th>
          </tr>
        </thead>
        <tbody>
          {orders.length === 0 && (
            <tr>
              <td colSpan={7} className="text-center py-12 text-muted">
                No orders found.
              </td>
            </tr>
          )}
          {orders.map((order) => {
            const nextStatuses = getNextStatuses(order.status);
            const isLoading = loading[order.id];

            return (
              <tr key={order.id} className="border-b border-border last:border-0 hover:bg-surface-hover/50 transition-colors">
                <td className="px-4 py-3">
                  <div>
                    <p className="font-bold font-heading text-xs tracking-wide">{order.orderNumber}</p>
                    <p className="text-xs text-muted">{formatDate(order.createdAt)}</p>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div>
                    <p className="font-medium">{order.user.name}</p>
                    <p className="text-xs text-muted">{order.user.email}</p>
                  </div>
                </td>
                <td className="px-4 py-3 max-w-[200px]">
                  <p className="truncate text-xs text-muted">
                    {order.orderItems.map((i) => `${i.quantity}x ${i.dish.name}`).join(", ")}
                  </p>
                </td>
                <td className="px-4 py-3 font-bold text-primary">
                  {formatCurrency(Number(order.totalPrice))}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-col gap-1">
                    <Badge variant={order.paymentMethod === "GCASH" ? "info" : "default"}>
                      {order.paymentMethod === "GCASH" ? "GCash" : "Cash"}
                    </Badge>
                    <Badge
                      variant={
                        order.paymentStatus === "VERIFIED"
                          ? "success"
                          : order.paymentStatus === "FAILED"
                          ? "danger"
                          : "warning"
                      }
                    >
                      {order.paymentStatus.toLowerCase()}
                    </Badge>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <OrderStatusBadge status={order.status} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {order.paymentStatus === "PENDING" && order.paymentMethod === "GCASH" && (
                      <Button
                        size="sm"
                        variant="outline"
                        loading={isLoading}
                        onClick={() => handleVerifyPayment(order.id)}
                      >
                        Verify
                      </Button>
                    )}
                    {nextStatuses.map((status) => (
                      <Button
                        key={status}
                        size="sm"
                        variant={status === "CANCELLED" ? "danger" : "primary"}
                        loading={isLoading}
                        onClick={() => handleStatusChange(order.id, status)}
                      >
                        {status === "CANCELLED" ? "Cancel" : status.charAt(0) + status.slice(1).toLowerCase()}
                      </Button>
                    ))}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
