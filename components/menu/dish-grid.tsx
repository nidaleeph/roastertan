"use client";

import { motion } from "framer-motion";
import { DishCard } from "./dish-card";

type MenuDish = {
  dish: {
    id: string;
    name: string;
    description: string;
    imageUrl: string;
    price: number;
    tags: string[];
  };
  remaining: number | null;
  soldOut: boolean;
};

type DishGridProps = {
  dishes: MenuDish[];
  onAddToCart?: (dishId: string) => void;
};

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

export function DishGrid({ dishes, onAddToCart }: DishGridProps) {
  if (dishes.length === 0) {
    return (
      <div className="text-center py-16 text-muted">
        <div className="text-4xl mb-4">🍽</div>
        <p className="text-lg">No dishes on the menu today.</p>
        <p className="text-sm">Check back tomorrow!</p>
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
    >
      {dishes.map((item) => (
        <DishCard
          key={item.dish.id}
          dish={item.dish}
          remaining={item.remaining}
          soldOut={item.soldOut}
          onAddToCart={onAddToCart}
        />
      ))}
    </motion.div>
  );
}
