"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import toast from "react-hot-toast";

type PendingComment = {
  id: string; text: string; createdAt: string;
  user: { name: string; email: string; avatarUrl: string | null };
  dish: { name: string };
};

type Props = { comments: PendingComment[]; onRefresh: () => void };

export function ModerationTable({ comments, onRefresh }: Props) {
  const [acting, setActing] = useState<string | null>(null);

  async function handleModerate(commentId: string, action: "APPROVED" | "REJECTED") {
    setActing(commentId);
    try {
      const res = await fetch("/api/comments/moderate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commentId, action }),
      });
      if (!res.ok) throw new Error();
      toast.success(`Comment ${action.toLowerCase()}`);
      onRefresh();
    } catch {
      toast.error("Failed to moderate comment");
    } finally {
      setActing(null);
    }
  }

  if (comments.length === 0) {
    return <p className="text-center text-muted py-8">No pending comments!</p>;
  }

  return (
    <div className="space-y-3">
      {comments.map((comment) => (
        <div key={comment.id} className="flex items-start gap-3 p-4 border border-border rounded-2xl bg-surface">
          <Avatar name={comment.user.name} src={comment.user.avatarUrl} size="sm" />
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <p className="text-sm font-semibold">{comment.user.name}</p>
              <Badge variant="info">{comment.dish.name}</Badge>
              <span className="text-xs text-muted">{formatDate(comment.createdAt)}</span>
            </div>
            <p className="text-sm text-foreground">{comment.text}</p>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button size="sm" variant="primary" loading={acting === comment.id}
              onClick={() => handleModerate(comment.id, "APPROVED")}>Approve</Button>
            <Button size="sm" variant="danger" loading={acting === comment.id}
              onClick={() => handleModerate(comment.id, "REJECTED")}>Reject</Button>
          </div>
        </div>
      ))}
    </div>
  );
}
