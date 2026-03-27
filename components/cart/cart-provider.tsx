"use client";

import { createContext, useContext, useState, useCallback, useEffect } from "react";
import {
  type CartItem,
  addToCart as addLogic,
  removeFromCart as removeLogic,
  updateQuantity as updateLogic,
  calculateTotal,
} from "@/modules/ordering/cart";

type CartContextType = {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (dishId: string) => void;
  updateItemQuantity: (dishId: string, quantity: number) => void;
  clearCart: () => void;
  total: number;
  count: number;
};

const CartContext = createContext<CartContextType>({
  items: [],
  addItem: () => {},
  removeItem: () => {},
  updateItemQuantity: () => {},
  clearCart: () => {},
  total: 0,
  count: 0,
});

export function useCart() {
  return useContext(CartContext);
}

const CART_KEY = "roastertan-cart";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem(CART_KEY);
    if (stored) {
      try { setItems(JSON.parse(stored)); } catch { /* ignore */ }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = useCallback(
    (item: CartItem) => setItems((prev) => addLogic(prev, item)),
    [],
  );
  const removeItem = useCallback(
    (dishId: string) => setItems((prev) => removeLogic(prev, dishId)),
    [],
  );
  const updateItemQuantity = useCallback(
    (dishId: string, quantity: number) =>
      setItems((prev) => updateLogic(prev, dishId, quantity)),
    [],
  );
  const clearCart = useCallback(() => setItems([]), []);

  const total = calculateTotal(items);
  const count = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{ items, addItem, removeItem, updateItemQuantity, clearCart, total, count }}
    >
      {children}
    </CartContext.Provider>
  );
}
