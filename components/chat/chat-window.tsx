"use client";

import { useState, useEffect, useRef } from "react";
import { ChatBubble } from "./chat-bubble";
import { ChatInput } from "./chat-input";
import { usePusherChannel } from "@/modules/notifications/use-pusher";

type ChatWindowProps = { conversationId: string; currentUserId: string };

export function ChatWindow({ conversationId, currentUserId }: ChatWindowProps) {
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`/api/chat/conversations/${conversationId}/messages`)
      .then((r) => r.json())
      .then(setMessages)
      .finally(() => setLoading(false));
  }, [conversationId]);

  usePusherChannel(`chat-${conversationId}`, "new-message", (data: any) => {
    setMessages((prev) => [...prev, data]);
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  async function handleSend(text: string) {
    await fetch(`/api/chat/conversations/${conversationId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
  }

  return (
    <div className="flex flex-col h-full">
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <p className="text-center text-muted py-8">Loading messages...</p>
        ) : messages.length === 0 ? (
          <p className="text-center text-muted py-8">No messages yet. Say hello!</p>
        ) : (
          messages.map((msg) => (
            <ChatBubble key={msg.id} message={msg} isOwn={msg.senderId === currentUserId} />
          ))
        )}
      </div>
      <ChatInput onSend={handleSend} />
    </div>
  );
}
