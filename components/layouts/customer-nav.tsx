"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { NotificationBell } from "@/components/notifications/notification-bell";

type CustomerNavProps = {
  user?: { name: string; avatarUrl?: string | null; id?: string } | null;
  cartCount?: number;
};

export function CustomerNav({ user, cartCount = 0 }: CustomerNavProps) {
  const pathname = usePathname();

  return (
    <nav className="sticky top-0 z-40 bg-surface/80 backdrop-blur-md border-b border-border">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link
          href="/"
          className="font-heading font-extrabold text-xl bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent"
        >
          🔥 Roaster Tan
        </Link>

        <div className="flex items-center gap-4">
          <Link
            href="/menu"
            className={cn(
              "text-sm font-medium transition-colors",
              pathname === "/menu" ? "text-primary" : "text-muted hover:text-foreground",
            )}
          >
            Menu
          </Link>

          {user && (
            <>
              <Link
                href="/dashboard"
                className={cn(
                  "text-sm font-medium transition-colors",
                  pathname === "/dashboard" ? "text-primary" : "text-muted hover:text-foreground",
                )}
              >
                My Orders
              </Link>
              <Link
                href="/support"
                className={cn("text-sm font-medium transition-colors", pathname === "/support" ? "text-primary" : "text-muted hover:text-foreground")}
              >
                Chat
              </Link>
              <Link
                href="/favorites"
                className={cn("text-sm font-medium transition-colors", pathname === "/favorites" ? "text-primary" : "text-muted hover:text-foreground")}
              >
                Favorites
              </Link>
              <Link
                href="/loyalty"
                className={cn("text-sm font-medium transition-colors", pathname === "/loyalty" ? "text-primary" : "text-muted hover:text-foreground")}
              >
                Rewards
              </Link>
              <NotificationBell userId={user.id ?? ""} />
              <Link href="/checkout" className="relative">
                <span className="text-xl">🛒</span>
                {cartCount > 0 && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -top-2 -right-2 bg-primary text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold"
                  >
                    {cartCount}
                  </motion.span>
                )}
              </Link>
              <Avatar name={user.name} src={user.avatarUrl} size="sm" />
            </>
          )}

          {!user && (
            <Link
              href="/login"
              className="bg-primary text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-primary-dark transition-colors"
            >
              Login
            </Link>
          )}

          <ThemeToggle />
        </div>
      </div>
    </nav>
  );
}
