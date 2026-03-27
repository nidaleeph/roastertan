"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import toast from "react-hot-toast";

type EmailLog = {
  id: string; toEmail: string; templateName: string; subject: string;
  status: string; category: string; sentAt: string | null; error: string | null;
  createdAt: string; toUser?: { name: string } | null;
};

type Props = { logs: EmailLog[]; onRefresh: () => void };

const STATUS_VARIANT: Record<string, "success" | "warning" | "danger" | "default" | "info"> = {
  SENT: "success", HELD: "warning", BLOCKED: "danger", FAILED: "danger", QUEUED: "info",
};

export function EmailLogTable({ logs, onRefresh }: Props) {
  const [releasing, setReleasing] = useState<string | null>(null);

  async function handleRelease(id: string) {
    setReleasing(id);
    try {
      const res = await fetch("/api/email/release", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailLogIds: [id] }),
      });
      if (!res.ok) throw new Error();
      toast.success("Email released and sent!");
      onRefresh();
    } catch { toast.error("Failed to release email"); }
    finally { setReleasing(null); }
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-muted">
            <th className="pb-3 font-medium">Recipient</th>
            <th className="pb-3 font-medium">Template</th>
            <th className="pb-3 font-medium">Subject</th>
            <th className="pb-3 font-medium">Category</th>
            <th className="pb-3 font-medium">Status</th>
            <th className="pb-3 font-medium">Date</th>
            <th className="pb-3 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => (
            <tr key={log.id} className="border-b border-border">
              <td className="py-3">
                <p className="font-medium">{log.toUser?.name ?? log.toEmail}</p>
                <p className="text-xs text-muted">{log.toEmail}</p>
              </td>
              <td className="py-3 font-mono text-xs">{log.templateName}</td>
              <td className="py-3 max-w-[200px] truncate">{log.subject}</td>
              <td className="py-3"><Badge variant="info">{log.category}</Badge></td>
              <td className="py-3"><Badge variant={STATUS_VARIANT[log.status] ?? "default"}>{log.status}</Badge></td>
              <td className="py-3 text-xs text-muted">{formatDate(log.createdAt)}</td>
              <td className="py-3">
                {log.status === "HELD" && (
                  <Button size="sm" variant="outline" loading={releasing === log.id} onClick={() => handleRelease(log.id)}>Release</Button>
                )}
                {log.status === "FAILED" && log.error && (
                  <span className="text-xs text-error" title={log.error}>Error</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
