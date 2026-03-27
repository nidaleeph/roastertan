"use client";

import { useState, useEffect } from "react";
import { EmailStats } from "@/components/email/email-stats";
import { EmailLogTable } from "@/components/email/email-log-table";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function EmailHubPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [stats, setStats] = useState({ total: 0, sent: 0, held: 0, blocked: 0, failed: 0 });
  const [filter, setFilter] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchLogs() {
    const url = filter ? `/api/email/logs?status=${filter}` : "/api/email/logs";
    const res = await fetch(url);
    const data = await res.json();
    setLogs(data.logs ?? []);

    const allRes = await fetch("/api/email/logs");
    const allData = await allRes.json();
    const allLogs = allData.logs ?? [];
    setStats({
      total: allData.total ?? 0,
      sent: allLogs.filter((l: any) => l.status === "SENT").length,
      held: allLogs.filter((l: any) => l.status === "HELD").length,
      blocked: allLogs.filter((l: any) => l.status === "BLOCKED").length,
      failed: allLogs.filter((l: any) => l.status === "FAILED").length,
    });
    setLoading(false);
  }

  useEffect(() => { fetchLogs(); }, [filter]);

  const statuses = [null, "SENT", "HELD", "BLOCKED", "FAILED", "QUEUED"];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-heading font-bold text-3xl">Email Hub</h1>
        <Link href="/admin/email/rules"><Button variant="outline">Manage Rules</Button></Link>
      </div>
      <EmailStats stats={stats} />
      <div className="flex gap-2 mt-6 mb-4">
        {statuses.map((s) => (
          <button key={s ?? "all"} onClick={() => setFilter(s)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
              filter === s ? "bg-primary text-white" : "bg-surface border border-border text-muted hover:text-foreground"
            }`}>{s ?? "All"}</button>
        ))}
      </div>
      {loading ? <p className="text-muted">Loading emails...</p> : <EmailLogTable logs={logs} onRefresh={fetchLogs} />}
    </div>
  );
}
