"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";
import toast from "react-hot-toast";

type Voucher = {
  id: string; code: string; type: string; discountPercent: number | null;
  discountAmount: string | null; freeMeal: boolean; maxUses: number | null;
  usedCount: number; active: boolean; expiresAt: string | null; createdAt: string;
  user?: { name: string; email: string } | null;
};

type Props = { vouchers: Voucher[]; onRefresh: () => void };

export function PromoTable({ vouchers, onRefresh }: Props) {
  async function handleDeactivate(id: string) {
    try {
      await fetch("/api/admin/promos", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      toast.success("Voucher deactivated");
      onRefresh();
    } catch {
      toast.error("Failed to deactivate");
    }
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-muted">
            <th className="pb-3 font-medium">Code</th>
            <th className="pb-3 font-medium">Type</th>
            <th className="pb-3 font-medium">Discount</th>
            <th className="pb-3 font-medium">User</th>
            <th className="pb-3 font-medium">Uses</th>
            <th className="pb-3 font-medium">Status</th>
            <th className="pb-3 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {vouchers.map((v) => (
            <tr key={v.id} className="border-b border-border">
              <td className="py-3 font-mono font-bold">{v.code}</td>
              <td className="py-3"><Badge variant="info">{v.type}</Badge></td>
              <td className="py-3">
                {v.freeMeal ? "FREE MEAL" : v.discountPercent ? `${v.discountPercent}%` : v.discountAmount ? formatCurrency(Number(v.discountAmount)) : "—"}
              </td>
              <td className="py-3 text-sm">{v.user?.name ?? "Global"}</td>
              <td className="py-3">{v.usedCount}/{v.maxUses ?? "∞"}</td>
              <td className="py-3">
                <Badge variant={v.active ? "success" : "danger"}>{v.active ? "Active" : "Inactive"}</Badge>
              </td>
              <td className="py-3">
                {v.active && <Button size="sm" variant="danger" onClick={() => handleDeactivate(v.id)}>Deactivate</Button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
