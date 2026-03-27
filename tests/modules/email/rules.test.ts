import { describe, it, expect } from "vitest";
import { checkEmailRules, type EmailRuleCheck } from "@/modules/email/rules";

describe("email rules engine", () => {
  const baseCheck: EmailRuleCheck = {
    toEmail: "customer@example.com",
    toUserId: "user-1",
    category: "order",
  };

  it("returns SEND when no rules match", () => {
    const result = checkEmailRules([], baseCheck);
    expect(result.action).toBe("SEND");
  });

  it("returns BLOCKED when email is blocked", () => {
    const rules = [
      { id: "r1", type: "BLOCK_EMAIL" as const, targetEmail: "customer@example.com", targetUserId: null, targetCategory: null, active: true },
    ];
    const result = checkEmailRules(rules, baseCheck);
    expect(result.action).toBe("BLOCKED");
    expect(result.ruleId).toBe("r1");
  });

  it("returns BLOCKED when category is blocked", () => {
    const rules = [
      { id: "r2", type: "BLOCK_CATEGORY" as const, targetEmail: null, targetUserId: null, targetCategory: "order", active: true },
    ];
    const result = checkEmailRules(rules, baseCheck);
    expect(result.action).toBe("BLOCKED");
  });

  it("returns HELD when user is held", () => {
    const rules = [
      { id: "r3", type: "HOLD_USER" as const, targetEmail: null, targetUserId: "user-1", targetCategory: null, active: true },
    ];
    const result = checkEmailRules(rules, baseCheck);
    expect(result.action).toBe("HELD");
  });

  it("returns HELD when HOLD_ALL is active", () => {
    const rules = [
      { id: "r4", type: "HOLD_ALL" as const, targetEmail: null, targetUserId: null, targetCategory: null, active: true },
    ];
    const result = checkEmailRules(rules, baseCheck);
    expect(result.action).toBe("HELD");
  });

  it("ignores inactive rules", () => {
    const rules = [
      { id: "r5", type: "BLOCK_EMAIL" as const, targetEmail: "customer@example.com", targetUserId: null, targetCategory: null, active: false },
    ];
    const result = checkEmailRules(rules, baseCheck);
    expect(result.action).toBe("SEND");
  });

  it("BLOCK takes priority over HOLD", () => {
    const rules = [
      { id: "r6", type: "HOLD_ALL" as const, targetEmail: null, targetUserId: null, targetCategory: null, active: true },
      { id: "r7", type: "BLOCK_EMAIL" as const, targetEmail: "customer@example.com", targetUserId: null, targetCategory: null, active: true },
    ];
    const result = checkEmailRules(rules, baseCheck);
    expect(result.action).toBe("BLOCKED");
  });
});
