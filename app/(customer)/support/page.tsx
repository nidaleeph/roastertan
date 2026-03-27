"use client";

import { useState, useEffect } from "react";
import { ChatWindow } from "@/components/chat/chat-window";
import { Card } from "@/components/ui/card";
import { PushPermission } from "@/components/notifications/push-permission";

export default function CustomerChatPage() {
  const [conversation, setConversation] = useState<any>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function init() {
      const [convRes, profileRes] = await Promise.all([
        fetch("/api/chat/conversations"), fetch("/api/user/profile"),
      ]);
      const conv = await convRes.json();
      const profile = await profileRes.json();
      setConversation(conv);
      setUserId(profile.id);
      setLoading(false);
    }
    init();
  }, []);

  if (loading) return <p className="text-center text-muted py-12">Loading chat...</p>;

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <h1 className="font-heading font-bold text-3xl">Chat with Us</h1>
      <PushPermission />
      <Card className="h-[500px] overflow-hidden flex flex-col">
        {conversation && userId && (
          <ChatWindow conversationId={conversation.id} currentUserId={userId} />
        )}
      </Card>
    </div>
  );
}
