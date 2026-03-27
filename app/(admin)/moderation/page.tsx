"use client";

import { useState, useEffect } from "react";
import { ModerationTable } from "@/components/admin/moderation-table";

export default function ModerationPage() {
  const [comments, setComments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  function fetchPending() {
    fetch("/api/comments/moderate")
      .then((r) => r.json())
      .then(setComments)
      .finally(() => setLoading(false));
  }

  useEffect(() => { fetchPending(); }, []);

  return (
    <div>
      <h1 className="font-heading font-bold text-3xl mb-6">Comment Moderation</h1>
      <p className="text-muted mb-6">{comments.length} comment{comments.length !== 1 ? "s" : ""} pending approval</p>
      {loading ? (
        <p className="text-muted">Loading...</p>
      ) : (
        <ModerationTable comments={comments} onRefresh={fetchPending} />
      )}
    </div>
  );
}
