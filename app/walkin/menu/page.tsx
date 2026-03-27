"use client";

import { useState, useEffect } from "react";
import { DishGrid } from "@/components/menu/dish-grid";
import { WalkinCta } from "@/components/walkin/walkin-cta";
import { Badge } from "@/components/ui/badge";

export default function WalkinMenuPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/walkin/menu")
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-center text-muted py-12">Loading menu...</p>;

  const dishes = (data?.dishes ?? []).map((d: any) => ({
    dish: { id: d.id, name: d.name, description: d.description, imageUrl: d.imageUrl, price: d.price, tags: d.tags },
    remaining: d.remaining,
    soldOut: d.soldOut || !d.available,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-heading font-bold text-3xl">Today&apos;s Menu</h1>
        <Badge variant={data?.open ? "success" : "danger"}>
          {data?.open ? "Open Now" : "Closed"}
        </Badge>
      </div>

      <WalkinCta />

      <DishGrid dishes={dishes} />

      <div className="text-center py-8">
        <p className="text-sm text-muted">
          Want to order? Sign in or create an account to place your order and track it in real-time.
        </p>
      </div>
    </div>
  );
}
