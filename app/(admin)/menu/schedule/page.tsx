"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import toast from "react-hot-toast";

export default function MenuSchedulePage() {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [dishes, setDishes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchData() {
    const [schedRes, dishRes] = await Promise.all([
      fetch("/api/menu/schedule"), fetch("/api/admin/dishes"),
    ]);
    // Note: /api/admin/dishes may not have a GET — fall back to empty
    setSchedules(await schedRes.json().catch(() => []));
    setDishes(await dishRes.json().catch(() => []));
    setLoading(false);
  }

  useEffect(() => { fetchData(); }, []);

  async function handleAddSchedule(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/menu/schedule", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dishId: form.get("dishId"), date: form.get("date"), published: true }),
      });
      if (!res.ok) throw new Error();
      toast.success("Dish scheduled!");
      fetchData();
      (e.target as HTMLFormElement).reset();
    } catch { toast.error("Failed to schedule"); }
  }

  if (loading) return <p className="text-muted">Loading...</p>;

  // Group schedules by date
  const byDate = schedules.reduce((acc: any, s: any) => {
    const date = new Date(s.date).toISOString().split("T")[0];
    if (!acc[date]) acc[date] = [];
    acc[date].push(s);
    return acc;
  }, {});

  return (
    <div>
      <h1 className="font-heading font-bold text-3xl mb-6">Menu Schedule</h1>

      <Card className="p-4 mb-6">
        <h3 className="font-heading font-bold mb-3">Schedule a Dish</h3>
        <form onSubmit={handleAddSchedule} className="flex gap-3 items-end">
          <div className="flex-1">
            <label className="text-sm font-medium block mb-1">Dish</label>
            <select name="dishId" required className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-primary">
              <option value="">Select dish...</option>
              {dishes.map((d: any) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Date</label>
            <input type="date" name="date" required min={new Date().toISOString().split("T")[0]}
              className="rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-primary" />
          </div>
          <Button type="submit">Schedule</Button>
        </form>
      </Card>

      <div className="space-y-4">
        {Object.entries(byDate).sort().map(([date, items]: any) => (
          <Card key={date} className="p-4">
            <h3 className="font-heading font-bold mb-2">
              {new Date(date).toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric" })}
            </h3>
            <div className="flex flex-wrap gap-2">
              {items.map((s: any) => (
                <Badge key={s.id} variant={s.published ? "primary" : "default"}>
                  {s.dish?.name ?? "Unknown"} {s.orderLimit ? `(limit: ${s.orderLimit})` : ""}
                </Badge>
              ))}
            </div>
          </Card>
        ))}
        {Object.keys(byDate).length === 0 && <p className="text-muted text-center py-8">No scheduled dishes. Add some above!</p>}
      </div>
    </div>
  );
}
