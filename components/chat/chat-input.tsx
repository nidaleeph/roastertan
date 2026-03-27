"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

type ChatInputProps = { onSend: (text: string) => void; disabled?: boolean };

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [text, setText] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim());
    setText("");
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 p-4 border-t border-border bg-surface">
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message..."
        disabled={disabled} className="flex-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted outline-none focus:border-primary" />
      <Button type="submit" size="sm" disabled={!text.trim() || disabled}>Send</Button>
    </form>
  );
}
