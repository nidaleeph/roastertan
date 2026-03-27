import { describe, it, expect } from "vitest";
import { canTransitionStatus, getNextStatuses } from "@/modules/payment/verification";

describe("payment verification state machine", () => {
  it("PENDING can transition to PREPARING or CANCELLED", () => {
    const next = getNextStatuses("PENDING");
    expect(next).toContain("PREPARING");
    expect(next).toContain("CANCELLED");
    expect(next).not.toContain("COMPLETED");
  });

  it("PREPARING can transition to READY or CANCELLED", () => {
    const next = getNextStatuses("PREPARING");
    expect(next).toContain("READY");
    expect(next).toContain("CANCELLED");
  });

  it("READY can transition to COMPLETED", () => {
    const next = getNextStatuses("READY");
    expect(next).toContain("COMPLETED");
  });

  it("COMPLETED cannot transition further", () => {
    const next = getNextStatuses("COMPLETED");
    expect(next).toHaveLength(0);
  });

  it("canTransitionStatus validates valid transition", () => {
    expect(canTransitionStatus("PENDING", "PREPARING")).toBe(true);
  });

  it("canTransitionStatus rejects invalid transition", () => {
    expect(canTransitionStatus("PENDING", "COMPLETED")).toBe(false);
  });
});
