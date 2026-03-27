"use client";

import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatConversationPreview, getTimeAgo } from "@/modules/chat/conversations";

type Conversation = {
  id: string; customer: { name: string; avatarUrl: string | null; email: string };
  unreadByAdmin: number; lastMessageAt: string; messages: Array<{ text: string }>;
};

type Props = { conversations: Conversation[]; selectedId: string | null; onSelect: (id: string) => void };

export function ChatSidebar({ conversations, selectedId, onSelect }: Props) {
  return (
    <div className="w-72 border-r border-border bg-surface overflow-y-auto">
      <div className="p-4 border-b border-border"><h2 className="font-heading font-bold">Conversations</h2></div>
      {conversations.length === 0 ? (
        <p className="text-center text-muted py-8 text-sm">No conversations yet</p>
      ) : (
        conversations.map((conv) => (
          <button key={conv.id} onClick={() => onSelect(conv.id)}
            className={cn("w-full text-left p-3 flex items-start gap-3 hover:bg-surface-hover transition-colors border-b border-border",
              selectedId === conv.id && "bg-primary/5")}>
            <Avatar name={conv.customer.name} src={conv.customer.avatarUrl} size="sm" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold truncate">{conv.customer.name}</p>
                <span className="text-xs text-muted">{getTimeAgo(new Date(conv.lastMessageAt))}</span>
              </div>
              <p className="text-xs text-muted truncate">
                {conv.messages[0] ? formatConversationPreview(conv.messages[0].text) : "No messages"}
              </p>
            </div>
            {conv.unreadByAdmin > 0 && <Badge variant="primary" className="shrink-0">{conv.unreadByAdmin}</Badge>}
          </button>
        ))
      )}
    </div>
  );
}
