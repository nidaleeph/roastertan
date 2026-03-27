"use client";

import { useState, useEffect } from "react";
import { ActivityLogTable } from "@/components/admin/activity-log-table";

export default function ActivityLogPage() {
  const [data, setData] = useState<any>({ logs: [], total: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/activity-log").then((r) => r.json()).then(setData).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 className="font-heading font-bold text-3xl mb-6">Activity Log</h1>
      <p className="text-muted mb-4">{data.total} total actions</p>
      {loading ? <p className="text-muted">Loading...</p> : <ActivityLogTable logs={data.logs} />}
    </div>
  );
}
