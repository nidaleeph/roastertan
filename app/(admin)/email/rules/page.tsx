"use client";

import { useState, useEffect } from "react";
import { EmailRuleForm } from "@/components/email/email-rule-form";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import toast from "react-hot-toast";

export default function EmailRulesPage() {
  const [rules, setRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchRules() {
    const res = await fetch("/api/email/rules");
    setRules(await res.json());
    setLoading(false);
  }

  useEffect(() => { fetchRules(); }, []);

  async function handleDelete(id: string) {
    try {
      await fetch(`/api/email/rules?id=${id}`, { method: "DELETE" });
      toast.success("Rule deleted");
      fetchRules();
    } catch { toast.error("Failed to delete rule"); }
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="font-heading font-bold text-3xl mb-6">Email Rules</h1>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <EmailRuleForm onCreated={fetchRules} />
        <div>
          <h2 className="font-heading font-bold text-lg mb-3">Active Rules</h2>
          {loading ? <p className="text-muted">Loading...</p> : rules.length === 0 ? (
            <Card className="p-6 text-center text-muted">No email rules configured</Card>
          ) : (
            <div className="space-y-2">
              {rules.map((rule) => (
                <Card key={rule.id} className="p-3 flex items-center justify-between">
                  <div>
                    <Badge variant={rule.active ? "primary" : "default"}>{rule.type}</Badge>
                    <p className="text-sm text-muted mt-1">{rule.targetEmail ?? rule.targetCategory ?? rule.targetUser?.name ?? "All emails"}</p>
                  </div>
                  <Button size="sm" variant="danger" onClick={() => handleDelete(rule.id)}>Delete</Button>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
