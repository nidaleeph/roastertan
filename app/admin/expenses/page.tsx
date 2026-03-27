"use client";

import { useState, useEffect } from "react";
import { ExpenseForm } from "@/components/expenses/expense-form";
import { ExpenseTable } from "@/components/expenses/expense-table";
import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

export default function ExpensesPage() {
  const [data, setData] = useState<any>({ expenses: [], summary: { byType: [], total: 0 } });
  const [loading, setLoading] = useState(true);

  async function fetchExpenses() {
    const res = await fetch("/api/expenses");
    setData(await res.json());
    setLoading(false);
  }

  useEffect(() => { fetchExpenses(); }, []);

  return (
    <div>
      <h1 className="font-heading font-bold text-3xl mb-6">Expense Tracker</h1>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {data.summary.byType.map((t: any) => (
          <Card key={t.type} className="p-4 text-center">
            <p className="text-xs text-muted">{t.type}</p>
            <p className="font-heading font-bold text-xl">{formatCurrency(t.total)}</p>
          </Card>
        ))}
        <Card className="p-4 text-center">
          <p className="text-xs text-muted">Total</p>
          <p className="font-heading font-bold text-xl text-primary">{formatCurrency(data.summary.total)}</p>
        </Card>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ExpenseForm onCreated={fetchExpenses} />
        <div className="lg:col-span-2">
          {loading ? <p className="text-muted">Loading...</p> : <ExpenseTable expenses={data.expenses} onRefresh={fetchExpenses} />}
        </div>
      </div>
    </div>
  );
}
