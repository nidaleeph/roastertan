"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import toast from "react-hot-toast";

type CommentFormProps = { dishId: string; onSubmitted: () => void };

export function CommentForm({ dishId, onSubmitted }: CommentFormProps) {
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dishId, text }),
      });
      if (!res.ok) throw new Error();
      toast.success("Comment submitted for approval!");
      setText("");
      onSubmitted();
    } catch {
      toast.error("Failed to submit comment");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Add a comment..."
        maxLength={500}
        className="flex-1 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground placeholder:text-muted outline-none focus:border-primary"
      />
      <Button type="submit" size="sm" loading={submitting} disabled={!text.trim()}>Post</Button>
    </form>
  );
}
