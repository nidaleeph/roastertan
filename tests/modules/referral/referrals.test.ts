import { describe, it, expect } from "vitest";
import { isValidReferralCode } from "@/modules/referral/referrals";

describe("referral helpers", () => {
  it("rejects empty code", () => { expect(isValidReferralCode("")).toBe(false); });
  it("rejects whitespace", () => { expect(isValidReferralCode("   ")).toBe(false); });
  it("accepts valid code", () => { expect(isValidReferralCode("abc123")).toBe(true); });
});
