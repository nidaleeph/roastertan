import { describe, it, expect } from "vitest";
import { formatConversationPreview, getTimeAgo } from "@/modules/chat/conversations";

describe("conversation helpers", () => {
  it("formatConversationPreview truncates long messages", () => {
    const long = "a".repeat(200);
    const preview = formatConversationPreview(long);
    expect(preview.length).toBeLessThanOrEqual(103);
    expect(preview.endsWith("...")).toBe(true);
  });

  it("formatConversationPreview keeps short messages", () => {
    expect(formatConversationPreview("Hello")).toBe("Hello");
  });

  it("getTimeAgo returns 'just now' for recent times", () => {
    expect(getTimeAgo(new Date())).toBe("just now");
  });

  it("getTimeAgo returns minutes for recent past", () => {
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
    expect(getTimeAgo(fiveMinAgo)).toBe("5m ago");
  });
});
