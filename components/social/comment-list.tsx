"use client";

import { useState, useEffect } from "react";
import { CommentCard } from "./comment-card";
import { CommentForm } from "./comment-form";

type CommentListProps = { dishId: string };

export function CommentList({ dishId }: CommentListProps) {
  const [comments, setComments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  function fetchComments() {
    fetch(`/api/comments?dishId=${dishId}`)
      .then((r) => r.json())
      .then(setComments)
      .finally(() => setLoading(false));
  }

  useEffect(() => { fetchComments(); }, [dishId]);

  return (
    <div>
      <CommentForm dishId={dishId} onSubmitted={fetchComments} />
      <div className="mt-4">
        {loading ? (
          <p className="text-muted text-sm">Loading comments...</p>
        ) : comments.length === 0 ? (
          <p className="text-muted text-sm">No comments yet.</p>
        ) : (
          comments.map((c) => <CommentCard key={c.id} comment={c} />)
        )}
      </div>
    </div>
  );
}
