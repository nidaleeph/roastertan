"use client";

import { use, useState, useEffect } from "react";
import { usePusherChannel } from "@/modules/notifications/use-pusher";
import { OrderStatusTracker, OrderStatusBadge } from "@/components/orders/order-status";
import { OrderQR } from "@/components/orders/order-qr";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";

type OrderItem = {
  id: string;
  quantity: number;
  unitPrice: number | string;
  dish: { name: string; imageUrl: string };
};

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  totalPrice: number | string;
  screenshotUrl?: string | null;
  qrCode: string;
  pickupTime: string;
  createdAt: string;
  orderItems: OrderItem[];
};

const TERMINAL_STATUSES = ["COMPLETED", "CANCELLED"];

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/orders/${id}`)
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error ?? "Failed to load order");
        }
        return res.json();
      })
      .then((data) => setOrder(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  usePusherChannel(`order-${id}`, "status-update", (data: { status: string }) => {
    setOrder((prev) => (prev ? { ...prev, status: data.status } : prev));
  });

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8 flex flex-col gap-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <p className="text-error text-lg">{error ?? "Order not found"}</p>
      </div>
    );
  }

  const showQR = !TERMINAL_STATUSES.includes(order.status);

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading font-bold text-2xl">{order.orderNumber}</h1>
          <p className="text-sm text-muted">{formatDate(order.createdAt)}</p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      {/* Status Tracker */}
      <Card>
        <h2 className="font-heading font-semibold text-base mb-5">Order Status</h2>
        <OrderStatusTracker status={order.status} />
      </Card>

      {/* QR Code */}
      {showQR && (
        <Card className="flex flex-col items-center py-6">
          <h2 className="font-heading font-semibold text-base mb-4">Pickup QR</h2>
          <OrderQR qrCode={order.qrCode} orderNumber={order.orderNumber} />
        </Card>
      )}

      {/* Items */}
      <Card>
        <h2 className="font-heading font-semibold text-base mb-3">Items</h2>
        <div className="flex flex-col gap-2">
          {order.orderItems.map((item) => (
            <div key={item.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
              <span className="text-sm font-medium">
                {item.quantity}× {item.dish.name}
              </span>
              <span className="text-sm font-semibold text-primary">
                {formatCurrency(Number(item.unitPrice) * item.quantity)}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
          <span className="font-semibold">Total</span>
          <span className="font-bold text-lg text-primary">{formatCurrency(Number(order.totalPrice))}</span>
        </div>
      </Card>

      {/* Payment Info */}
      <Card>
        <h2 className="font-heading font-semibold text-base mb-3">Payment</h2>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted">Method</span>
            <span className="text-sm font-medium">
              {order.paymentMethod === "GCASH" ? "GCash" : "Cash on Pickup"}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted">Status</span>
            <Badge variant={order.paymentStatus === "VERIFIED" ? "success" : order.paymentStatus === "FAILED" ? "danger" : "warning"}>
              {order.paymentStatus === "VERIFIED" ? "Verified" : order.paymentStatus === "FAILED" ? "Failed" : "Pending"}
            </Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted">Pickup Time</span>
            <span className="text-sm font-medium">{formatDate(order.pickupTime)}</span>
          </div>
        </div>
      </Card>

      {/* Receipt Download */}
      {order.status === "COMPLETED" && (
        <a href={`/api/receipts/${order.id}`} target="_blank" rel="noopener noreferrer">
          <Button variant="outline" className="w-full">📄 Download Receipt</Button>
        </a>
      )}
    </div>
  );
}
