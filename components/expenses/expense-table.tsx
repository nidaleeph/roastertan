"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";
import toast from "react-hot-toast";

type Expense = { id: string; type: string; description: string; amount: string; date: string; notes: string | null };
type Props = { expenses: Expense[]; onRefresh: () => void };

const TYPE_VARIANT: Record<string, "primary" | "warning" | "info"> = {
  INGREDIENT: "primary", GAS: "warning", MISC: "info",
};

export function ExpenseTable({ expenses, onRefresh }: Props) {
  async function handleDelete(id: string) {
    try {
      await fetch("/api/expenses", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      toast.success("Expense deleted");
      onRefresh();
    } catch { toast.error("Failed to delete"); }
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="border-b border-border text-left text-muted">
          <th className="pb-3 font-medium">Type</th><th className="pb-3 font-medium">Description</th>
          <th className="pb-3 font-medium">Amount</th><th className="pb-3 font-medium">Date</th>
          <th className="pb-3 font-medium">Notes</th><th className="pb-3 font-medium">Actions</th>
        </tr></thead>
        <tbody>
          {expenses.map((e) => (
            <tr key={e.id} className="border-b border-border">
              <td className="py-3"><Badge variant={TYPE_VARIANT[e.type] ?? "default"}>{e.type}</Badge></td>
              <td className="py-3">{e.description}</td>
              <td className="py-3 font-bold">{formatCurrency(Number(e.amount))}</td>
              <td className="py-3 text-xs text-muted">{formatDate(e.date)}</td>
              <td className="py-3 text-xs text-muted max-w-[150px] truncate">{e.notes ?? "—"}</td>
              <td className="py-3"><Button size="sm" variant="danger" onClick={() => handleDelete(e.id)}>Delete</Button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
