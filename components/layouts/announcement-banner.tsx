"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";

type AnnouncementBannerProps = {
  text: string;
  active: boolean;
};

export function AnnouncementBanner({ text, active }: AnnouncementBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  if (!active || dismissed || !text) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: "auto", opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        className="bg-gradient-to-r from-primary to-secondary text-dark-base text-center py-2 px-4 text-sm font-semibold relative"
      >
        {text}
        <button
          onClick={() => setDismissed(true)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-base/60 hover:text-dark-base"
          aria-label="Dismiss announcement"
        >
          ✕
        </button>
      </motion.div>
    </AnimatePresence>
  );
}
