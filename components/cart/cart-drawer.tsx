"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useCart } from "./cart-provider";
import { CartItemRow } from "./cart-item";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";

type CartDrawerProps = {
  open: boolean;
  onClose: () => void;
};

export function CartDrawer({ open, onClose }: CartDrawerProps) {
  const { items, updateItemQuantity, removeItem, total, count } = useCart();

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 bg-black/40 z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="fixed right-0 top-0 bottom-0 w-full max-w-sm bg-surface border-l border-border z-50 flex flex-col"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
          >
            <div className="p-4 border-b border-border flex items-center justify-between">
              <h2 className="font-heading font-bold text-lg">Cart ({count})</h2>
              <button onClick={onClose} className="text-muted hover:text-foreground">✕</button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {items.length === 0 ? (
                <div className="text-center text-muted py-12">
                  <div className="text-4xl mb-3">🛒</div>
                  <p>Your cart is empty</p>
                </div>
              ) : (
                items.map((item) => (
                  <CartItemRow
                    key={item.dishId}
                    item={item}
                    onUpdateQuantity={(q) => updateItemQuantity(item.dishId, q)}
                    onRemove={() => removeItem(item.dishId)}
                  />
                ))
              )}
            </div>

            {items.length > 0 && (
              <div className="p-4 border-t border-border">
                <div className="flex items-center justify-between mb-4">
                  <span className="font-medium">Total</span>
                  <span className="font-heading font-bold text-xl text-primary">{formatCurrency(total)}</span>
                </div>
                <Link href="/checkout" onClick={onClose}>
                  <Button className="w-full" size="lg">Checkout</Button>
                </Link>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
