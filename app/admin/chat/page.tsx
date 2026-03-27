"use client";

import { useState, useEffect } from "react";
import { ChatSidebar } from "@/components/chat/chat-sidebar";
import { ChatWindow } from "@/components/chat/chat-window";
import { Card } from "@/components/ui/card";
import { usePusherChannel } from "@/modules/notifications/use-pusher";

export default function AdminChatPage() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [adminId, setAdminId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchConversations() {
    const res = await fetch("/api/chat/conversations");
    const data = await res.json();
    setConversations(data);
    setLoading(false);
  }

  useEffect(() => {
    fetchConversations();
    fetch("/api/user/profile").then((r) => r.json()).then((p) => setAdminId(p.id));
  }, []);

  usePusherChannel("admin-chat", "message-received", () => fetchConversations());

  return (
    <div>
      <h1 className="font-heading font-bold text-3xl mb-6">Customer Chat</h1>
      <Card className="h-[600px] overflow-hidden flex">
        <ChatSidebar conversations={conversations} selectedId={selectedId} onSelect={setSelectedId} />
        <div className="flex-1">
          {selectedId && adminId ? (
            <ChatWindow conversationId={selectedId} currentUserId={adminId} />
          ) : (
            <div className="flex items-center justify-center h-full text-muted">
              <p>Select a conversation to start chatting</p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
