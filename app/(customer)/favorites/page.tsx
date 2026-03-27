"use client";

import { useState, useEffect } from "react";
import { DishCard } from "@/components/menu/dish-card";
import { motion } from "framer-motion";

export default function FavoritesPage() {
  const [favorites, setFavorites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/favorites")
      .then((r) => r.json())
      .then(setFavorites)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-center text-muted py-12">Loading favorites...</p>;

  return (
    <div>
      <h1 className="font-heading font-bold text-3xl mb-6">My Favorites</h1>
      {favorites.length === 0 ? (
        <div className="text-center py-16 text-muted">
          <div className="text-4xl mb-4">🤍</div>
          <p className="text-lg">No favorites yet</p>
          <p className="text-sm">Heart a dish to save it here!</p>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {favorites.map((fav: any) => (
            <DishCard
              key={fav.id}
              dish={{
                id: fav.dish.id,
                name: fav.dish.name,
                description: fav.dish.description,
                imageUrl: fav.dish.imageUrl,
                price: Number(fav.dish.price),
                tags: fav.dish.tags,
              }}
              remaining={null}
              soldOut={!fav.dish.available}
            />
          ))}
        </motion.div>
      )}
    </div>
  );
}
