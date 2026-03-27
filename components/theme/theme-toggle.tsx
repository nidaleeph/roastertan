"use client";

import { useTheme } from "./theme-provider";
import { motion } from "framer-motion";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="relative h-8 w-14 rounded-full bg-surface border border-border p-1 transition-colors"
      aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
    >
      <motion.div
        className="h-6 w-6 rounded-full bg-primary flex items-center justify-center text-white text-xs"
        animate={{ x: theme === "dark" ? 22 : 0 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
      >
        {theme === "light" ? "☀" : "🌙"}
      </motion.div>
    </button>
  );
}
