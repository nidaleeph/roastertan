import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";

type ChatBubbleProps = {
  message: { text: string; sender: { name: string; role: string; avatarUrl: string | null }; createdAt: string };
  isOwn: boolean;
};

export function ChatBubble({ message, isOwn }: ChatBubbleProps) {
  return (
    <div className={cn("flex gap-2 mb-3", isOwn && "flex-row-reverse")}>
      <Avatar name={message.sender.name} src={message.sender.avatarUrl} size="sm" />
      <div className={cn("max-w-[70%] rounded-2xl px-4 py-2.5",
        isOwn ? "bg-primary text-white rounded-br-sm" : "bg-surface border border-border rounded-bl-sm")}>
        <p className="text-sm">{message.text}</p>
        <p className={cn("text-xs mt-1", isOwn ? "text-white/60" : "text-muted")}>
          {new Date(message.createdAt).toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit" })}
        </p>
      </div>
    </div>
  );
}
