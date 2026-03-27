import { describe, it, expect } from "vitest";
import { aggregateDailySales, formatCsvRow } from "@/modules/analytics/sales";

describe("sales analytics", () => {
  it("aggregateDailySales groups by date", () => {
    const orders = [
      { createdAt: new Date("2026-03-25"), totalPrice: 85 },
      { createdAt: new Date("2026-03-25"), totalPrice: 95 },
      { createdAt: new Date("2026-03-26"), totalPrice: 110 },
    ];
    const result = aggregateDailySales(orders);
    expect(result).toHaveLength(2);
    expect(result[0].total).toBe(180);
    expect(result[0].count).toBe(2);
    expect(result[1].total).toBe(110);
  });

  it("aggregateDailySales returns empty for no orders", () => {
    expect(aggregateDailySales([])).toHaveLength(0);
  });

  it("formatCsvRow escapes commas and quotes", () => {
    expect(formatCsvRow(["hello", 'with "quotes"', "has, comma"])).toBe(
      'hello,"with ""quotes""","has, comma"',
    );
  });

  it("formatCsvRow handles simple values", () => {
    expect(formatCsvRow(["a", "b", "c"])).toBe("a,b,c");
  });
});
