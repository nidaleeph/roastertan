import { describe, it, expect } from "vitest";
import { validateOrderItems, validatePickupTime } from "@/modules/ordering/validation";

describe("order validation", () => {
  it("rejects empty items array", () => {
    const result = validateOrderItems([]);
    expect(result.valid).toBe(false);
    expect(result.error).toContain("empty");
  });

  it("accepts valid items", () => {
    const result = validateOrderItems([{ dishId: "1", quantity: 2 }]);
    expect(result.valid).toBe(true);
  });

  it("rejects items with quantity <= 0", () => {
    const result = validateOrderItems([{ dishId: "1", quantity: 0 }]);
    expect(result.valid).toBe(false);
  });

  it("rejects pickup time in the past", () => {
    const past = new Date("2020-01-01T10:00:00");
    const result = validatePickupTime(past);
    expect(result.valid).toBe(false);
  });

  it("accepts future pickup time", () => {
    const future = new Date(Date.now() + 3600000);
    const result = validatePickupTime(future);
    expect(result.valid).toBe(true);
  });
});
