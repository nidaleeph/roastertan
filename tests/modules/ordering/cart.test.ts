import { describe, it, expect } from "vitest";
import {
  addToCart,
  removeFromCart,
  updateQuantity,
  calculateTotal,
  type CartItem,
} from "@/modules/ordering/cart";

const sampleItem: CartItem = {
  dishId: "dish-1",
  name: "Adobo Bowl",
  price: 85,
  quantity: 1,
  imageUrl: "/test.jpg",
};

describe("cart logic", () => {
  it("addToCart adds new item", () => {
    const cart = addToCart([], sampleItem);
    expect(cart).toHaveLength(1);
    expect(cart[0].quantity).toBe(1);
  });

  it("addToCart increments quantity for existing item", () => {
    const cart = addToCart([sampleItem], sampleItem);
    expect(cart).toHaveLength(1);
    expect(cart[0].quantity).toBe(2);
  });

  it("removeFromCart removes item by dishId", () => {
    const cart = removeFromCart([sampleItem], "dish-1");
    expect(cart).toHaveLength(0);
  });

  it("updateQuantity changes item quantity", () => {
    const cart = updateQuantity([sampleItem], "dish-1", 5);
    expect(cart[0].quantity).toBe(5);
  });

  it("updateQuantity removes item when quantity is 0", () => {
    const cart = updateQuantity([sampleItem], "dish-1", 0);
    expect(cart).toHaveLength(0);
  });

  it("calculateTotal sums all items", () => {
    const items: CartItem[] = [
      { ...sampleItem, quantity: 2, price: 85 },
      { ...sampleItem, dishId: "dish-2", quantity: 1, price: 110 },
    ];
    expect(calculateTotal(items)).toBe(280);
  });

  it("calculateTotal returns 0 for empty cart", () => {
    expect(calculateTotal([])).toBe(0);
  });
});
