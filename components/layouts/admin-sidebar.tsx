"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/admin/dashboard", label: "Dashboard", icon: "📊" },
  { href: "/admin/orders", label: "Orders", icon: "🧾" },
  { href: "/admin/menu", label: "Menu", icon: "🍽️" },
  { href: "/admin/scan", label: "QR Scanner", icon: "📷" },
  { href: "/admin/chat", label: "Chat", icon: "💬" },
  { href: "/admin/email", label: "Email Hub", icon: "📧" },
  { href: "/admin/moderation", label: "Moderation", icon: "🛡" },
  { href: "/admin/promos", label: "Promos", icon: "🎟" },
  { href: "/admin/analytics", label: "Analytics", icon: "📈" },
  { href: "/admin/expenses", label: "Expenses", icon: "💰" },
  { href: "/admin/kitchen", label: "Kitchen", icon: "🍳" },
  { href: "/admin/activity-log", label: "Activity Log", icon: "📋" },
  { href: "/admin/menu/schedule", label: "Schedule", icon: "📅" },
  { href: "/admin/walkin-qr", label: "Walk-In QR", icon: "📱" },
  { href: "/admin/config", label: "Settings", icon: "⚙️" },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-56 shrink-0 border-r border-border bg-surface min-h-screen flex flex-col py-6">
      <div className="px-4 mb-8">
        <Link
          href="/admin/dashboard"
          className="font-heading font-extrabold text-lg bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent"
        >
          🔥 Admin Panel
        </Link>
      </div>

      <nav className="flex flex-col gap-1 px-2">
        {NAV_ITEMS.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/admin/dashboard" && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted hover:text-foreground hover:bg-surface-hover",
              )}
            >
              <span className="text-base">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
