import { Avatar } from "@/components/ui/avatar";
import { formatDate } from "@/lib/utils";

type CommentCardProps = {
  comment: {
    id: string; text: string; createdAt: string;
    user: { name: string; avatarUrl: string | null };
  };
};

export function CommentCard({ comment }: CommentCardProps) {
  return (
    <div className="flex gap-3 py-3 border-b border-border last:border-0">
      <Avatar name={comment.user.name} src={comment.user.avatarUrl} size="sm" />
      <div>
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold">{comment.user.name}</p>
          <p className="text-xs text-muted">{formatDate(comment.createdAt)}</p>
        </div>
        <p className="text-sm text-foreground mt-1">{comment.text}</p>
      </div>
    </div>
  );
}
