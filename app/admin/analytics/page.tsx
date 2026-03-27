"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RevenueChart } from "@/components/analytics/revenue-chart";
import { TopDishesChart } from "@/components/analytics/top-dishes-chart";
import { CostRevenueCompare } from "@/components/analytics/cost-revenue-compare";
import { formatCurrency } from "@/lib/utils";

export default function AnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);

  useEffect(() => {
    fetch(`/api/analytics/sales?days=${days}`)
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, [days]);

  if (loading) return <p className="text-muted">Loading analytics...</p>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-heading font-bold text-3xl">Analytics</h1>
        <div className="flex gap-2">
          {[7, 30, 90].map((d) => (
            <button key={d} onClick={() => setDays(d)}
              className={`px-3 py-1 rounded-full text-xs font-medium ${days === d ? "bg-primary text-white" : "bg-surface border border-border text-muted"}`}>
              {d}d
            </button>
          ))}
          <a href="/api/analytics/export?type=orders" download>
            <Button size="sm" variant="outline">Export Orders CSV</Button>
          </a>
          <a href="/api/analytics/export?type=expenses" download>
            <Button size="sm" variant="outline">Export Expenses CSV</Button>
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <Card className="p-6">
          <h2 className="font-heading font-bold text-lg mb-4">Revenue Trend</h2>
          <RevenueChart data={data?.sales ?? []} />
        </Card>
        <Card className="p-6">
          <h2 className="font-heading font-bold text-lg mb-4">Top Dishes</h2>
          <TopDishesChart data={data?.topDishes ?? []} />
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="font-heading font-bold text-lg mb-4">Revenue vs Expenses</h2>
        <CostRevenueCompare
          totalRevenue={data?.totalRevenue ?? 0}
          totalExpenses={data?.totalExpenses ?? 0}
          profit={data?.profit ?? 0}
        />
      </Card>
    </div>
  );
}
