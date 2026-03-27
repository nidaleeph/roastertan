"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";

export function PushPermission() {
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if ("Notification" in window) setPermission(Notification.permission);
  }, []);

  async function requestPermission() {
    setLoading(true);
    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm === "granted") {
        const registration = await navigator.serviceWorker.register("/sw.js");
        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
        });
        const json = subscription.toJSON();
        await fetch("/api/notifications/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: json.endpoint, keys: json.keys }),
        });
      }
    } catch (error) {
      console.error("Push registration failed:", error);
    } finally {
      setLoading(false);
    }
  }

  if (permission !== "default") return null;

  return (
    <div className="bg-surface border border-border rounded-2xl p-4 flex items-center justify-between">
      <div>
        <p className="text-sm font-semibold">Get notified when your order is ready</p>
        <p className="text-xs text-muted">Enable push notifications</p>
      </div>
      <Button size="sm" onClick={requestPermission} loading={loading}>Enable</Button>
    </div>
  );
}
