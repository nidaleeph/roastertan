import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getTodaysMenu, isSoldOut, getRemainingCount } from "@/modules/menu/schedule";
import { DishGrid } from "@/components/menu/dish-grid";

export default async function LandingPage() {
  const menu = await getTodaysMenu();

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
    <div>
      <section className="relative bg-gradient-to-br from-dark-base via-dark-base to-primary/20 text-white py-20 px-4">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="font-heading font-extrabold text-5xl sm:text-6xl mb-6">
            <span className="bg-gradient-to-r from-secondary to-primary bg-clip-text text-transparent">
              Fresh Filipino Bowls
            </span>
            <br />
            Ready for Pickup
          </h1>
          <p className="text-xl text-white/70 max-w-2xl mx-auto mb-8">
            3–5 handcrafted dishes daily. Rice and soft-boiled egg included.
            Order online, pick up Monday–Saturday.
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/menu">
              <Button size="lg">View Today&apos;s Menu</Button>
            </Link>
            <Link href="/register">
              <Button size="lg" variant="outline">Sign Up — Get 20% Off</Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-16">
        <h2 className="font-heading font-bold text-3xl text-center mb-8">
          🔥 Today&apos;s Menu
        </h2>
        <DishGrid dishes={dishes} />
      </section>
    </div>
  );
}
