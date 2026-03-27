"use client";

import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts";

type Props = { data: { name: string; totalSold: number }[] };

const COLORS = ["#FF6B35", "#FFD166", "#06D6A0", "#118AB2", "#073B4C"];

export function TopDishesChart({ data }: Props) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie data={data} dataKey="totalSold" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
          {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
        </Pie>
        <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid var(--border)", background: "var(--surface)" }} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}
