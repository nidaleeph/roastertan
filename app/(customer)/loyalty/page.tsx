"use client";

import { useState, useEffect } from "react";
import { LoyaltyProgress } from "@/components/loyalty/loyalty-progress";
import { LoyaltyStats } from "@/components/loyalty/loyalty-stats";
import { VoucherList } from "@/components/loyalty/voucher-list";
import { ReferralCard } from "@/components/social/referral-card";

export default function LoyaltyPage() {
  const [progress, setProgress] = useState<any>(null);
  const [referralCode, setReferralCode] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/loyalty").then((r) => r.json()),
      fetch("/api/user/profile").then((r) => r.json()),
    ]).then(([prog, profile]) => {
      setProgress(prog);
      setReferralCode(profile.referralCode ?? "");
      setLoading(false);
    });
  }, []);

  if (loading) return <p className="text-center text-muted py-12">Loading...</p>;

  return (
    <div className="space-y-8">
      <h1 className="font-heading font-bold text-3xl">Loyalty & Rewards</h1>

      {progress && (
        <>
          <LoyaltyStats stats={progress} />
          <LoyaltyProgress progress={progress} />
        </>
      )}

      <section>
        <h2 className="font-heading font-bold text-xl mb-4">Your Vouchers</h2>
        <VoucherList />
      </section>

      <section>
        <h2 className="font-heading font-bold text-xl mb-4">Refer a Friend</h2>
        <ReferralCard referralCode={referralCode} />
      </section>
    </div>
  );
}
