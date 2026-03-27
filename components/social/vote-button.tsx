"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";

type VoteButtonProps = { dishId: string; initialVoted: boolean; initialCount: number };

export function VoteButton({ dishId, initialVoted, initialCount }: VoteButtonProps) {
  const [voted, setVoted] = useState(initialVoted);
  const [count, setCount] = useState(initialCount);

  async function handleToggle() {
    const res = await fetch("/api/votes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dishId }),
    });
    const data = await res.json();
    setVoted(data.voted);
    setCount((prev) => prev + (data.voted ? 1 : -1));
  }

  return (
    <motion.div whileTap={{ scale: 0.95 }}>
      <Button
        variant={voted ? "primary" : "outline"}
        size="sm"
        onClick={handleToggle}
      >
        👍 {count}
      </Button>
    </motion.div>
  );
}
