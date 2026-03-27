"use client";

import { useState, useEffect } from "react";
import { VoucherForm } from "@/components/admin/voucher-form";
import { PromoTable } from "@/components/admin/promo-table";

export default function PromosPage() {
  const [vouchers, setVouchers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchVouchers() {
    const res = await fetch("/api/admin/promos");
    setVouchers(await res.json());
    setLoading(false);
  }

  useEffect(() => { fetchVouchers(); }, []);

  return (
    <div>
      <h1 className="font-heading font-bold text-3xl mb-6">Promos & Vouchers</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <VoucherForm onCreated={fetchVouchers} />
        <div className="lg:col-span-2">
          {loading ? <p className="text-muted">Loading...</p> : <PromoTable vouchers={vouchers} onRefresh={fetchVouchers} />}
        </div>
      </div>
    </div>
  );
}
