"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import toast from "react-hot-toast";

type ReferralCardProps = { referralCode: string };

export function ReferralCard({ referralCode }: ReferralCardProps) {
  const [stats, setStats] = useState({ total: 0, completed: 0 });

  useEffect(() => {
    fetch("/api/referrals")
      .then((r) => r.json())
      .then(setStats);
  }, []);

  function copyCode() {
    navigator.clipboard.writeText(referralCode);
    toast.success("Referral code copied!");
  }

  function shareLink() {
    const url = `${window.location.origin}/register?ref=${referralCode}`;
    navigator.clipboard.writeText(url);
    toast.success("Referral link copied!");
  }

  return (
    <Card className="p-4">
      <h3 className="font-heading font-bold mb-2">Invite Friends</h3>
      <p className="text-sm text-muted mb-3">
        Share your referral code and you&apos;ll both get a reward when they order!
      </p>
      <div className="flex items-center gap-2 mb-3">
        <code className="flex-1 bg-surface-hover border border-border rounded-xl px-4 py-2 font-mono font-bold text-primary text-center">
          {referralCode}
        </code>
        <Button size="sm" variant="outline" onClick={copyCode}>Copy</Button>
      </div>
      <Button size="sm" className="w-full" onClick={shareLink}>Share Referral Link</Button>
      <div className="flex gap-4 mt-3 text-sm text-muted">
        <span>Invited: {stats.total}</span>
        <span>Completed: {stats.completed}</span>
      </div>
    </Card>
  );
}
