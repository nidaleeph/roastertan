"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { OrderStatusBadge } from "@/components/orders/order-status";
import { formatCurrency, formatDate } from "@/lib/utils";

type OrderItem = {
  quantity: number;
  dish: { name: string };
};

type OrderCardProps = {
  order: {
    id: string;
    orderNumber: string;
    status: string;
    totalPrice: number | string;
    createdAt: string | Date;
    orderItems: OrderItem[];
  };
};

export function OrderCard({ order }: OrderCardProps) {
  const itemsSummary = order.orderItems
    .slice(0, 2)
    .map((i) => `${i.quantity}x ${i.dish.name}`)
    .join(", ");
  const extra = order.orderItems.length > 2 ? ` +${order.orderItems.length - 2} more` : "";

  return (
    <Link href={`/orders/${order.id}`}>
      <motion.div
        whileHover={{ scale: 1.015, y: -2 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
        className="rounded-2xl border border-border bg-surface p-4 shadow-sm hover:shadow-md hover:border-primary/30 transition-shadow cursor-pointer"
      >
        <div className="flex items-start justify-between gap-3 mb-2">
          <div>
            <p className="font-heading font-bold text-sm tracking-wide">{order.orderNumber}</p>
            <p className="text-xs text-muted mt-0.5">{formatDate(order.createdAt)}</p>
          </div>
          <OrderStatusBadge status={order.status} />
        </div>
        <p className="text-sm text-muted truncate">
          {itemsSummary}{extra}
        </p>
        <p className="mt-2 font-bold text-primary">{formatCurrency(Number(order.totalPrice))}</p>
      </motion.div>
    </Link>
  );
}
