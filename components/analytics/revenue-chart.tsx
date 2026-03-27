"use client";

import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

type Props = { data: { date: string; total: number }[] };

export function RevenueChart({ data }: Props) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="var(--muted)" />
        <YAxis tick={{ fontSize: 12 }} stroke="var(--muted)" />
        <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid var(--border)", background: "var(--surface)" }} />
        <Line type="monotone" dataKey="total" stroke="#FF6B35" strokeWidth={2} dot={{ r: 4, fill: "#FF6B35" }} />
      </LineChart>
    </ResponsiveContainer>
  );
}
