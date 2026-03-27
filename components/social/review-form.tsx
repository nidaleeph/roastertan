"use client";

import { useState } from "react";
import { StarRating } from "./star-rating";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ScreenshotUpload } from "@/components/payment/screenshot-upload";
import toast from "react-hot-toast";

type ReviewFormProps = {
  dishId: string;
  orderId: string;
  onSubmitted: () => void;
};

export function ReviewForm({ dishId, orderId, onSubmitted }: ReviewFormProps) {
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (rating === 0) { toast.error("Please select a rating"); return; }
    if (!text.trim()) { toast.error("Please write a review"); return; }

    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dishId, orderId, rating, text, photoUrl }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error);
      }
      toast.success("Review submitted! 🎉");
      onSubmitted();
    } catch (error: any) {
      toast.error(error.message ?? "Failed to submit review");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="p-4">
      <h3 className="font-heading font-bold mb-3">Leave a Review</h3>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="text-sm font-medium block mb-1">Rating</label>
          <StarRating value={rating} onChange={setRating} size="lg" />
        </div>
        <div>
          <label className="text-sm font-medium block mb-1">Your Review</label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground placeholder:text-muted outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            placeholder="How was the dish?"
          />
        </div>
        <div>
          <label className="text-sm font-medium block mb-1">Photo (optional)</label>
          <ScreenshotUpload onUpload={setPhotoUrl} />
        </div>
        <Button type="submit" className="w-full" loading={submitting}>Submit Review</Button>
      </form>
    </Card>
  );
}
