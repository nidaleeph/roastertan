import Image from "next/image";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { StarRating } from "./star-rating";
import { formatDate } from "@/lib/utils";

type ReviewCardProps = {
  review: {
    id: string; rating: number; text: string; photoUrl: string | null;
    createdAt: string; user: { name: string; avatarUrl: string | null };
  };
};

export function ReviewCard({ review }: ReviewCardProps) {
  return (
    <Card className="p-4">
      <div className="flex items-start gap-3">
        <Avatar name={review.user.name} src={review.user.avatarUrl} size="sm" />
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <p className="font-semibold text-sm">{review.user.name}</p>
            <p className="text-xs text-muted">{formatDate(review.createdAt)}</p>
          </div>
          <StarRating value={review.rating} readonly size="sm" />
          <p className="text-sm text-foreground mt-2">{review.text}</p>
          {review.photoUrl && (
            <div className="relative h-48 mt-3 rounded-xl overflow-hidden">
              <Image src={review.photoUrl} alt="Review photo" fill className="object-cover" sizes="(max-width: 640px) 100vw, 50vw" />
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
