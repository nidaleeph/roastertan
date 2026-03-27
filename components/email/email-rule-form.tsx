"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EMAIL_CATEGORIES } from "@/lib/constants";
import toast from "react-hot-toast";

type Props = { onCreated: () => void };

export function EmailRuleForm({ onCreated }: Props) {
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const type = form.get("type") as string;
    const data: any = { type, active: true };
    if (type === "BLOCK_EMAIL" || type === "HOLD_USER") data.targetEmail = form.get("targetEmail");
    if (type === "BLOCK_CATEGORY") data.targetCategory = form.get("targetCategory");

    try {
      const res = await fetch("/api/email/rules", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error();
      toast.success("Rule created!");
      onCreated();
      (e.target as HTMLFormElement).reset();
    } catch { toast.error("Failed to create rule"); }
    finally { setLoading(false); }
  }

  return (
    <Card className="p-4">
      <h3 className="font-heading font-bold mb-3">Add Email Rule</h3>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="text-sm font-medium block mb-1">Rule Type</label>
          <select name="type" required className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-primary">
            <option value="BLOCK_EMAIL">Block Email Address</option>
            <option value="BLOCK_CATEGORY">Block Category</option>
            <option value="HOLD_USER">Hold User Emails</option>
            <option value="HOLD_ALL">Hold All Emails</option>
          </select>
        </div>
        <Input label="Target Email (for BLOCK_EMAIL / HOLD_USER)" name="targetEmail" />
        <div>
          <label className="text-sm font-medium block mb-1">Target Category (for BLOCK_CATEGORY)</label>
          <select name="targetCategory" className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-primary">
            <option value="">-- Select --</option>
            {EMAIL_CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
          </select>
        </div>
        <Button type="submit" loading={loading} className="w-full">Create Rule</Button>
      </form>
    </Card>
  );
}
