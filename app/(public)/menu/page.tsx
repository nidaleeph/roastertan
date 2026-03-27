import type { Metadata } from "next";
import { getTodaysMenu, isSoldOut, getRemainingCount } from "@/modules/menu/schedule";
import { DishGrid } from "@/components/menu/dish-grid";
import { getBusinessConfig, isBusinessOpen } from "@/modules/menu/config";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Menu",
  description: "Today's fresh Filipino bowls at Roaster Tan. Order for pickup Monday–Saturday.",
};

export default async function MenuPage() {
  const [menu, config] = await Promise.all([getTodaysMenu(), getBusinessConfig()]);

  const open = isBusinessOpen(config);

  const dishes = menu.map((item) => ({
    dish: {
      id: item.dish.id,
      name: item.dish.name,
      description: item.dish.description,
      imageUrl: item.dish.imageUrl,
      price: Number(item.dish.price),
      tags: item.dish.tags,
    },
    remaining: getRemainingCount(item),
    soldOut: isSoldOut(item),
  }));

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-heading font-bold text-3xl">Today&apos;s Menu</h1>
        <Badge variant={open ? "success" : "danger"}>
          {open ? "Open Now" : "Closed"}
        </Badge>
      </div>

      {!open && (
        <div className="bg-surface border border-border rounded-2xl p-6 mb-8 text-center">
          <p className="text-muted">
            We&apos;re currently closed. Hours: {config.openTime}–{config.closeTime},{" "}
            {config.openDays.join(", ")}
          </p>
        </div>
      )}

      <DishGrid dishes={dishes} />
    </div>
  );
}
