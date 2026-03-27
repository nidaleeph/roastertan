import { describe, it, expect } from "vitest";
import { validateExpenseInput } from "@/modules/expenses/expenses";

describe("expense validation", () => {
  it("rejects empty description", () => {
    expect(validateExpenseInput({ description: "", amount: 100, type: "INGREDIENT" }).valid).toBe(false);
  });

  it("rejects zero amount", () => {
    expect(validateExpenseInput({ description: "Rice", amount: 0, type: "INGREDIENT" }).valid).toBe(false);
  });

  it("rejects negative amount", () => {
    expect(validateExpenseInput({ description: "Rice", amount: -10, type: "INGREDIENT" }).valid).toBe(false);
  });

  it("rejects invalid type", () => {
    expect(validateExpenseInput({ description: "Rice", amount: 100, type: "INVALID" }).valid).toBe(false);
  });

  it("accepts valid input", () => {
    expect(validateExpenseInput({ description: "Rice 25kg", amount: 1200, type: "INGREDIENT" }).valid).toBe(true);
  });
});
