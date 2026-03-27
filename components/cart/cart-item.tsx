"use client";

import Image from "next/image";
import { formatCurrency } from "@/lib/utils";
import { type CartItem as CartItemType } from "@/modules/ordering/cart";

type CartItemProps = {
  item: CartItemType;
  onUpdateQuantity: (quantity: number) => void;
  onRemove: () => void;
};

export function CartItemRow({ item, onUpdateQuantity, onRemove }: CartItemProps) {
  return (
    <div className="flex items-center gap-3 py-3 border-b border-border last:border-0">
      <Image src={item.imageUrl} alt={item.name} width={56} height={56} className="rounded-xl object-cover" />
      <div className="flex-1 min-w-0">
        <h4 className="font-semibold text-sm truncate">{item.name}</h4>
        <p className="text-primary font-bold text-sm">{formatCurrency(item.price)}</p>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onUpdateQuantity(item.quantity - 1)}
          className="w-7 h-7 rounded-full bg-surface-hover border border-border flex items-center justify-center text-sm"
        >−</button>
        <span className="w-6 text-center font-bold text-sm">{item.quantity}</span>
        <button
          onClick={() => onUpdateQuantity(item.quantity + 1)}
          className="w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center text-sm"
        >+</button>
      </div>
      <button onClick={onRemove} className="text-muted hover:text-error transition-colors text-sm" aria-label="Remove item">✕</button>
    </div>
  );
}
