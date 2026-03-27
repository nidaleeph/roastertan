import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function WalkinLandingPage() {
  return (
    <div className="text-center py-12">
      <div className="text-6xl mb-6">🔥</div>
      <h1 className="font-heading font-extrabold text-4xl mb-4">
        <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
          Welcome to Roaster Tan
        </span>
      </h1>
      <p className="text-lg text-muted mb-8 max-w-md mx-auto">
        Fresh Filipino bowls — rice and soft-boiled egg included.
        Browse our menu and order for pickup!
      </p>
      <Link href="/walkin/menu">
        <Button size="lg">View Today&apos;s Menu</Button>
      </Link>
    </div>
  );
}
