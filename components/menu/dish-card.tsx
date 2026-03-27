"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TagBadge } from "./tag-badge";
import { formatCurrency } from "@/lib/utils";

type DishCardProps = {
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
  onAddToCart?: (dishId: string) => void;
};

export function DishCard({ dish, remaining, soldOut, onAddToCart }: DishCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      transition={{ type: "spring", damping: 20, stiffness: 300 }}
    >
      <Card hover className="overflow-hidden">
        <div className="relative h-48 -mx-4 -mt-4 mb-3">
          <Image
            src={dish.imageUrl}
            alt={dish.name}
            fill
            className="object-cover"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
          {soldOut && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <Badge variant="danger" className="text-lg px-4 py-2">Sold Out</Badge>
            </div>
          )}
          {remaining !== null && !soldOut && remaining <= 5 && (
            <div className="absolute top-2 right-2">
              <Badge variant="warning">{remaining} left</Badge>
            </div>
          )}
        </div>

        <h3 className="font-heading font-bold text-lg text-foreground">{dish.name}</h3>
        <p className="text-muted text-sm mt-1 line-clamp-2">{dish.description}</p>

        <div className="flex flex-wrap gap-1.5 mt-2">
          {dish.tags.map((tag) => <TagBadge key={tag} tag={tag} />)}
        </div>

        <div className="flex items-center justify-between mt-4">
          <span className="text-xl font-heading font-bold text-primary">
            {formatCurrency(dish.price)}
          </span>
          <Button size="sm" disabled={soldOut} onClick={() => onAddToCart?.(dish.id)}>
            {soldOut ? "Sold Out" : "Add to Cart"}
          </Button>
        </div>
      </Card>
    </motion.div>
  );
}
