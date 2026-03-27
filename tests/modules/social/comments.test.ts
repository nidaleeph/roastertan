import { describe, it, expect } from "vitest";
import { validateCommentInput } from "@/modules/social/comments";

describe("comment helpers", () => {
  it("rejects empty text", () => { expect(validateCommentInput("").valid).toBe(false); });
  it("rejects whitespace-only", () => { expect(validateCommentInput("   ").valid).toBe(false); });
  it("rejects over 500 chars", () => { expect(validateCommentInput("a".repeat(501)).valid).toBe(false); });
  it("accepts valid text", () => { expect(validateCommentInput("Looks delicious!").valid).toBe(true); });
});
