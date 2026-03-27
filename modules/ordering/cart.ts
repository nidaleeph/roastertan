export type CartItem = {
  dishId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
};

export function addToCart(cart: CartItem[], item: CartItem): CartItem[] {
  const existing = cart.find((i) => i.dishId === item.dishId);
  if (existing) {
    return cart.map((i) =>
      i.dishId === item.dishId ? { ...i, quantity: i.quantity + 1 } : i,
    );
  }
  return [...cart, { ...item, quantity: 1 }];
}

export function removeFromCart(cart: CartItem[], dishId: string): CartItem[] {
  return cart.filter((i) => i.dishId !== dishId);
}

export function updateQuantity(
  cart: CartItem[],
  dishId: string,
  quantity: number,
): CartItem[] {
  if (quantity <= 0) return removeFromCart(cart, dishId);
  return cart.map((i) => (i.dishId === dishId ? { ...i, quantity } : i));
}

export function calculateTotal(cart: CartItem[]): number {
  return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
}
