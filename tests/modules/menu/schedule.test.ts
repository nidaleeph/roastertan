import { describe, it, expect } from "vitest";
import { isSoldOut, getRemainingCount } from "@/modules/menu/schedule";

describe("menu schedule helpers", () => {
  it("isSoldOut returns true when orderCount >= orderLimit", () => {
    expect(isSoldOut({ orderCount: 20, orderLimit: 20 })).toBe(true);
  });

  it("isSoldOut returns false when no limit set", () => {
    expect(isSoldOut({ orderCount: 100, orderLimit: null })).toBe(false);
  });

  it("isSoldOut returns false when under limit", () => {
    expect(isSoldOut({ orderCount: 5, orderLimit: 20 })).toBe(false);
  });

  it("getRemainingCount returns correct remaining", () => {
    expect(getRemainingCount({ orderCount: 15, orderLimit: 20 })).toBe(5);
  });

  it("getRemainingCount returns null when no limit", () => {
    expect(getRemainingCount({ orderCount: 15, orderLimit: null })).toBeNull();
  });
});
