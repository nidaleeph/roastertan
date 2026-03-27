import { describe, it, expect } from "vitest";
import {
  generateVoucherCode,
  calculateDiscount,
  isVoucherValid,
  type VoucherLike,
} from "@/modules/loyalty/vouchers";

describe("voucher helpers", () => {
  it("generateVoucherCode produces 8-char uppercase code", () => {
    const code = generateVoucherCode();
    expect(code.length).toBe(8);
    expect(code).toMatch(/^[A-Z0-9]+$/);
  });

  it("generateVoucherCode produces unique codes", () => {
    const codes = new Set(Array.from({ length: 100 }, () => generateVoucherCode()));
    expect(codes.size).toBe(100);
  });

  it("calculateDiscount applies percentage correctly", () => {
    const voucher: VoucherLike = { discountPercent: 20, discountAmount: null, freeMeal: false };
    expect(calculateDiscount(voucher, 100)).toBe(20);
  });

  it("calculateDiscount applies fixed amount", () => {
    const voucher: VoucherLike = { discountPercent: null, discountAmount: 15, freeMeal: false };
    expect(calculateDiscount(voucher, 100)).toBe(15);
  });

  it("calculateDiscount caps at order total", () => {
    const voucher: VoucherLike = { discountPercent: null, discountAmount: 200, freeMeal: false };
    expect(calculateDiscount(voucher, 100)).toBe(100);
  });

  it("calculateDiscount returns full amount for free meal", () => {
    const voucher: VoucherLike = { discountPercent: null, discountAmount: null, freeMeal: true };
    expect(calculateDiscount(voucher, 85)).toBe(85);
  });

  it("isVoucherValid returns true for active unexpired voucher", () => {
    const voucher = {
      active: true, expiresAt: new Date(Date.now() + 86400000),
      maxUses: 10, usedCount: 5,
    };
    expect(isVoucherValid(voucher)).toBe(true);
  });

  it("isVoucherValid returns false for inactive voucher", () => {
    expect(isVoucherValid({ active: false, expiresAt: null, maxUses: null, usedCount: 0 })).toBe(false);
  });

  it("isVoucherValid returns false for expired voucher", () => {
    const voucher = {
      active: true, expiresAt: new Date(Date.now() - 86400000),
      maxUses: null, usedCount: 0,
    };
    expect(isVoucherValid(voucher)).toBe(false);
  });

  it("isVoucherValid returns false when max uses reached", () => {
    const voucher = { active: true, expiresAt: null, maxUses: 5, usedCount: 5 };
    expect(isVoucherValid(voucher)).toBe(false);
  });

  it("isVoucherValid allows null maxUses (unlimited)", () => {
    const voucher = { active: true, expiresAt: null, maxUses: null, usedCount: 999 };
    expect(isVoucherValid(voucher)).toBe(true);
  });
});
