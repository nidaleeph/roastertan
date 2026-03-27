import { describe, it, expect } from "vitest";
import { calculateWaitTime, getQueuePosition } from "@/modules/ordering/queue";

describe("order queue", () => {
  it("calculateWaitTime returns estimate based on orders ahead", () => {
    expect(calculateWaitTime(3, 10)).toBe(30); // 3 orders * 10 min avg
  });

  it("calculateWaitTime returns 0 for no orders ahead", () => {
    expect(calculateWaitTime(0, 10)).toBe(0);
  });

  it("calculateWaitTime uses default 8 min if no average", () => {
    expect(calculateWaitTime(2, 0)).toBe(16); // 2 * 8 default
  });

  it("getQueuePosition calculates correctly", () => {
    const orders = [
      { id: "a", status: "PREPARING" },
      { id: "b", status: "PREPARING" },
      { id: "c", status: "PREPARING" },
    ];
    expect(getQueuePosition(orders, "c")).toBe(3);
  });

  it("getQueuePosition returns 0 for order not in queue", () => {
    const orders = [{ id: "a", status: "PREPARING" }];
    expect(getQueuePosition(orders, "z")).toBe(0);
  });
});
