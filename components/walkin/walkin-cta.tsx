import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function WalkinCta() {
  return (
    <Card className="p-6 text-center bg-gradient-to-r from-primary/10 to-secondary/10 border-primary/20">
      <h3 className="font-heading font-bold text-lg mb-2">Join Roaster Tan!</h3>
      <p className="text-sm text-muted mb-4">
        Create an account to earn loyalty rewards, track orders, and get exclusive vouchers.
      </p>
      <Link href="/register">
        <Button size="sm">Sign Up — Get 20% Off First Order</Button>
      </Link>
    </Card>
  );
}
