import { describe, it, expect } from "vitest";
import { calculateAverageRating, validateReviewInput } from "@/modules/social/reviews";

describe("review helpers", () => {
  it("calculateAverageRating returns correct average", () => {
    expect(calculateAverageRating([{ rating: 5 }, { rating: 4 }, { rating: 3 }])).toBe(4);
  });
  it("calculateAverageRating returns 0 for empty array", () => {
    expect(calculateAverageRating([])).toBe(0);
  });
  it("calculateAverageRating rounds to 1 decimal", () => {
    expect(calculateAverageRating([{ rating: 5 }, { rating: 4 }])).toBe(4.5);
  });
  it("validateReviewInput rejects rating below 1", () => {
    expect(validateReviewInput({ rating: 0, text: "Good" }).valid).toBe(false);
  });
  it("validateReviewInput rejects rating above 5", () => {
    expect(validateReviewInput({ rating: 6, text: "Good" }).valid).toBe(false);
  });
  it("validateReviewInput rejects empty text", () => {
    expect(validateReviewInput({ rating: 5, text: "" }).valid).toBe(false);
  });
  it("validateReviewInput accepts valid input", () => {
    expect(validateReviewInput({ rating: 5, text: "Delicious!" }).valid).toBe(true);
  });
});
