"use client";

import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from "recharts";
import { formatCurrency } from "@/lib/utils";

type Props = { totalRevenue: number; totalExpenses: number; profit: number };

export function CostRevenueCompare({ totalRevenue, totalExpenses, profit }: Props) {
  const data = [
    { name: "Revenue", value: totalRevenue },
    { name: "Expenses", value: totalExpenses },
    { name: "Profit", value: profit },
  ];

  return (
    <div>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={data}>
          <XAxis dataKey="name" stroke="var(--muted)" />
          <YAxis stroke="var(--muted)" />
          <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid var(--border)", background: "var(--surface)" }} />
          <Bar dataKey="value" radius={[8, 8, 0, 0]}>
            {data.map((entry, i) => (
              <Cell key={i} fill={i === 0 ? "#06D6A0" : i === 1 ? "#FF6B35" : "#118AB2"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <div className="flex justify-around mt-4 text-sm">
        <span className="text-accent font-bold">Revenue: {formatCurrency(totalRevenue)}</span>
        <span className="text-primary font-bold">Expenses: {formatCurrency(totalExpenses)}</span>
        <span className="text-info font-bold">Profit: {formatCurrency(profit)}</span>
      </div>
    </div>
  );
}
