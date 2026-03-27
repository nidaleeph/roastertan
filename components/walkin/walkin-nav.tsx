import Link from "next/link";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export function WalkinNav({ businessName }: { businessName: string }) {
  return (
    <nav className="sticky top-0 z-40 bg-surface/80 backdrop-blur-md border-b border-border">
      <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
        <span className="font-heading font-extrabold text-lg bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
          🔥 {businessName}
        </span>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="text-xs text-primary font-semibold hover:underline"
          >
            Sign in for rewards
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </nav>
  );
}
