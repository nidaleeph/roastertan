"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

type NotificationItemProps = {
  notification: {
    id: string; type: string; title: string; message: string;
    read: boolean; link: string | null; createdAt: string;
  };
  onMarkRead: (id: string) => void;
};

const TYPE_ICONS: Record<string, string> = {
  ORDER: "📦", PROMO: "🎉", CHAT: "💬", SYSTEM: "🔔",
};

export function NotificationItem({ notification, onMarkRead }: NotificationItemProps) {
  const content = (
    <div
      className={cn("flex items-start gap-3 p-3 rounded-xl transition-colors cursor-pointer",
        notification.read ? "opacity-60" : "bg-primary/5")}
      onClick={() => !notification.read && onMarkRead(notification.id)}
    >
      <span className="text-xl mt-0.5">{TYPE_ICONS[notification.type] ?? "🔔"}</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground">{notification.title}</p>
        <p className="text-xs text-muted truncate">{notification.message}</p>
      </div>
      {!notification.read && <div className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0" />}
    </div>
  );
  if (notification.link) return <Link href={notification.link}>{content}</Link>;
  return content;
}
