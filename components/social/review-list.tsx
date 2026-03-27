"use client";

import { useState, useEffect } from "react";
import { ReviewCard } from "./review-card";
import { StarRating } from "./star-rating";

type ReviewListProps = { dishId: string };

export function ReviewList({ dishId }: ReviewListProps) {
  const [reviews, setReviews] = useState<any[]>([]);
  const [average, setAverage] = useState(0);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/reviews?dishId=${dishId}`)
      .then((r) => r.json())
      .then((data) => {
        setReviews(data.reviews ?? []);
        setAverage(data.average ?? 0);
        setCount(data.count ?? 0);
      })
      .finally(() => setLoading(false));
  }, [dishId]);

  if (loading) return <p className="text-muted text-sm">Loading reviews...</p>;

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <StarRating value={Math.round(average)} readonly size="md" />
        <span className="font-heading font-bold text-lg">{average}</span>
        <span className="text-muted text-sm">({count} review{count !== 1 ? "s" : ""})</span>
      </div>
      {reviews.length === 0 ? (
        <p className="text-muted text-sm">No reviews yet. Be the first!</p>
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => <ReviewCard key={r.id} review={r} />)}
        </div>
      )}
    </div>
  );
}
