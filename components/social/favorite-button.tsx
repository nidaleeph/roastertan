"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

type FavoriteButtonProps = { dishId: string; initialFavorited: boolean };

export function FavoriteButton({ dishId, initialFavorited }: FavoriteButtonProps) {
  const [favorited, setFavorited] = useState(initialFavorited);
  const [loading, setLoading] = useState(false);

  async function handleToggle() {
    setLoading(true);
    try {
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dishId }),
      });
      const data = await res.json();
      setFavorited(data.favorited);
      toast.success(data.favorited ? "Added to favorites!" : "Removed from favorites");
    } catch {
      toast.error("Failed to update favorite");
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.button
      onClick={handleToggle}
      disabled={loading}
      whileTap={{ scale: 0.8 }}
      className="text-2xl transition-transform"
      aria-label={favorited ? "Remove from favorites" : "Add to favorites"}
    >
      {favorited ? "❤️" : "🤍"}
    </motion.button>
  );
}
