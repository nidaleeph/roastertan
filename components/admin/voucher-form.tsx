"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import toast from "react-hot-toast";

type Props = { onCreated: () => void };

export function VoucherForm({ onCreated }: Props) {
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    const form = new FormData(e.currentTarget);
    const data: any = {
      type: "CUSTOM",
      discountPercent: form.get("discountPercent") ? Number(form.get("discountPercent")) : undefined,
      discountAmount: form.get("discountAmount") ? Number(form.get("discountAmount")) : undefined,
      freeMeal: form.get("freeMeal") === "on",
      maxUses: form.get("maxUses") ? Number(form.get("maxUses")) : undefined,
      expiresAt: form.get("expiresAt") || undefined,
    };

    try {
      const res = await fetch("/api/admin/promos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error();
      toast.success("Voucher created!");
      onCreated();
      (e.target as HTMLFormElement).reset();
    } catch {
      toast.error("Failed to create voucher");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="p-4">
      <h3 className="font-heading font-bold mb-3">Create Custom Voucher</h3>
      <form onSubmit={handleSubmit} className="space-y-3">
        <Input label="Discount % (e.g., 20)" name="discountPercent" type="number" min="1" max="100" />
        <Input label="Or Fixed Amount ₱ (e.g., 50)" name="discountAmount" type="number" step="0.01" />
        <div className="flex items-center gap-2">
          <input type="checkbox" name="freeMeal" id="freeMeal" />
          <label htmlFor="freeMeal" className="text-sm">Free Meal Voucher</label>
        </div>
        <Input label="Max Uses (empty = unlimited)" name="maxUses" type="number" />
        <Input label="Expires At" name="expiresAt" type="date" />
        <Button type="submit" loading={loading} className="w-full">Create Voucher</Button>
      </form>
    </Card>
  );
}
