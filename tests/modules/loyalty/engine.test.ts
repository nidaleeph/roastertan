import { describe, it, expect } from "vitest";
import {
  shouldAwardFifthOrderDiscount,
  shouldAwardStreakReward,
  isConsecutiveDay,
  getNextMilestone,
} from "@/modules/loyalty/engine";

describe("loyalty engine", () => {
  it("shouldAwardFifthOrderDiscount at 5th order", () => {
    expect(shouldAwardFifthOrderDiscount(5)).toBe(true);
  });

  it("shouldAwardFifthOrderDiscount at 10th order", () => {
    expect(shouldAwardFifthOrderDiscount(10)).toBe(true);
  });

  it("shouldAwardFifthOrderDiscount not at 3rd", () => {
    expect(shouldAwardFifthOrderDiscount(3)).toBe(false);
  });

  it("shouldAwardStreakReward at 5 consecutive days", () => {
    expect(shouldAwardStreakReward(5)).toBe(true);
  });

  it("shouldAwardStreakReward not at 3", () => {
    expect(shouldAwardStreakReward(3)).toBe(false);
  });

  it("isConsecutiveDay returns true for next day", () => {
    const yesterday = new Date("2026-03-26");
    const today = new Date("2026-03-27");
    expect(isConsecutiveDay(yesterday, today)).toBe(true);
  });

  it("isConsecutiveDay returns false for same day", () => {
    const today = new Date("2026-03-27");
    expect(isConsecutiveDay(today, today)).toBe(false);
  });

  it("isConsecutiveDay returns false for gap", () => {
    const twoDaysAgo = new Date("2026-03-25");
    const today = new Date("2026-03-27");
    expect(isConsecutiveDay(twoDaysAgo, today)).toBe(false);
  });

  it("getNextMilestone shows orders until next discount", () => {
    const result = getNextMilestone(3);
    expect(result.ordersUntilDiscount).toBe(2);
    expect(result.nextMilestone).toBe(5);
  });

  it("getNextMilestone at exact milestone", () => {
    const result = getNextMilestone(5);
    expect(result.ordersUntilDiscount).toBe(5);
    expect(result.nextMilestone).toBe(10);
  });
});
