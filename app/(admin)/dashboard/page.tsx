import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin Dashboard" };

async function getStats() {
  const { prisma } = await import("@/lib/prisma");

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [totalOrders, todayOrders, pendingPayments, revenueResult] = await Promise.all([
    prisma.order.count(),
    prisma.order.count({ where: { createdAt: { gte: today, lt: tomorrow } } }),
    prisma.order.count({ where: { paymentStatus: "PENDING", paymentMethod: "GCASH" } }),
    prisma.order.aggregate({
      _sum: { totalPrice: true },
      where: { status: { not: "CANCELLED" } },
    }),
  ]);

  return {
    totalOrders,
    todayOrders,
    pendingPayments,
    totalRevenue: Number(revenueResult._sum.totalPrice ?? 0),
  };
}

export default async function AdminDashboardPage() {
  const stats = await getStats();

  const cards = [
    { label: "Total Orders", value: stats.totalOrders, icon: "🧾" },
    { label: "Today's Orders", value: stats.todayOrders, icon: "📅" },
    { label: "Pending Payments", value: stats.pendingPayments, icon: "⏳" },
    { label: "Total Revenue", value: formatCurrency(stats.totalRevenue), icon: "💰" },
  ];

  return (
    <div className="p-8">
      <h1 className="font-heading font-bold text-3xl mb-8">Dashboard</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => (
          <Card key={card.label} className="flex flex-col gap-2">
            <div className="text-3xl">{card.icon}</div>
            <p className="text-2xl font-heading font-bold text-foreground">{card.value}</p>
            <p className="text-sm text-muted">{card.label}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
