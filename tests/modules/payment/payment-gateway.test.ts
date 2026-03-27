import { describe, it, expect } from "vitest";
import { getAvailablePaymentMethods, isPayMongoEnabled } from "@/modules/payment/payment-gateway";

describe("payment gateway", () => {
  it("isPayMongoEnabled returns false when env not set", () => {
    expect(isPayMongoEnabled()).toBe(false);
  });

  it("getAvailablePaymentMethods always includes GCASH and CASH_ON_PICKUP", () => {
    const methods = getAvailablePaymentMethods();
    expect(methods).toContainEqual(expect.objectContaining({ id: "GCASH" }));
    expect(methods).toContainEqual(expect.objectContaining({ id: "CASH_ON_PICKUP" }));
  });

  it("getAvailablePaymentMethods length is 2 when PayMongo disabled", () => {
    const methods = getAvailablePaymentMethods();
    expect(methods.length).toBe(2);
  });
});
