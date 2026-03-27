"use client";

import { useState, useEffect } from "react";
import { VoucherCard } from "./voucher-card";

export function VoucherList() {
  const [vouchers, setVouchers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/vouchers")
      .then((r) => r.json())
      .then(setVouchers)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-muted text-sm">Loading vouchers...</p>;

  const active = vouchers.filter((v) => v.active);
  if (active.length === 0) return <p className="text-muted text-sm">No vouchers available yet. Keep ordering!</p>;

  return (
    <div className="space-y-3">
      {active.map((v) => (
        <VoucherCard key={v.id} voucher={{ ...v, discountAmount: v.discountAmount ? Number(v.discountAmount) : null }} />
      ))}
    </div>
  );
}
