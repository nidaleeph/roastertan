"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import toast from "react-hot-toast";

type Props = { onCreated: () => void };

export function ExpenseForm({ onCreated }: Props) {
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const form = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: form.get("type"), description: form.get("description"),
          amount: Number(form.get("amount")), date: form.get("date") || undefined,
          notes: form.get("notes") || undefined,
        }),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error); }
      toast.success("Expense added!");
      onCreated();
      (e.target as HTMLFormElement).reset();
    } catch (error: any) { toast.error(error.message ?? "Failed to add expense"); }
    finally { setLoading(false); }
  }

  return (
    <Card className="p-4">
      <h3 className="font-heading font-bold mb-3">Add Expense</h3>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="text-sm font-medium block mb-1">Type</label>
          <select name="type" required className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-primary">
            <option value="INGREDIENT">Ingredient</option>
            <option value="GAS">Gas</option>
            <option value="MISC">Miscellaneous</option>
          </select>
        </div>
        <Input label="Description" name="description" required placeholder="e.g., Rice 25kg" />
        <Input label="Amount (₱)" name="amount" type="number" step="0.01" required />
        <Input label="Date" name="date" type="date" />
        <Input label="Notes (optional)" name="notes" placeholder="Any notes..." />
        <Button type="submit" loading={loading} className="w-full">Add Expense</Button>
      </form>
    </Card>
  );
}
