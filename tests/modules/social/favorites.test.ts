import { describe, it, expect } from "vitest";
import { isFavorited } from "@/modules/social/favorites";

describe("favorites helpers", () => {
  it("returns true when dish is in list", () => { expect(isFavorited([{ dishId: "d1" }], "d1")).toBe(true); });
  it("returns false when not in list", () => { expect(isFavorited([{ dishId: "d1" }], "d2")).toBe(false); });
  it("returns false for empty list", () => { expect(isFavorited([], "d1")).toBe(false); });
});
