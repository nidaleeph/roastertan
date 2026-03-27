type OrderItemInput = { dishId: string; quantity: number };
type ValidationResult = { valid: true } | { valid: false; error: string };

export function validateOrderItems(items: OrderItemInput[]): ValidationResult {
  if (items.length === 0) {
    return { valid: false, error: "Cart is empty" };
  }
  for (const item of items) {
    if (item.quantity <= 0) {
      return { valid: false, error: "Item quantity must be greater than 0" };
    }
  }
  return { valid: true };
}

export function validatePickupTime(pickupTime: Date): ValidationResult {
  if (pickupTime.getTime() < Date.now()) {
    return { valid: false, error: "Pickup time cannot be in the past" };
  }
  return { valid: true };
}
