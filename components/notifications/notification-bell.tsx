"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { NotificationDropdown } from "./notification-dropdown";
import { usePusherChannel } from "@/modules/notifications/use-pusher";

export function NotificationBell({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetch("/api/notifications")
      .then((r) => r.json())
      .then((data) => setUnreadCount(data.unreadCount ?? 0));
  }, []);

  usePusherChannel(`user-${userId}`, "notification", () => {
    setUnreadCount((prev) => prev + 1);
  });

  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} className="relative text-xl hover:scale-110 transition-transform" aria-label="Notifications">
        🔔
        {unreadCount > 0 && (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}
            className="absolute -top-1 -right-1 bg-primary text-white text-xs rounded-full h-4 w-4 flex items-center justify-center font-bold">
            {unreadCount > 9 ? "9+" : unreadCount}
          </motion.span>
        )}
      </button>
      <NotificationDropdown open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
