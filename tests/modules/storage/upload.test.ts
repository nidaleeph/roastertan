import { describe, it, expect } from "vitest";
import { validateFile, generateStorageKey } from "@/modules/storage/upload";

describe("upload validation", () => {
  it("rejects files over 5MB", () => {
    const result = validateFile({ size: 6 * 1024 * 1024, type: "image/jpeg" });
    expect(result.valid).toBe(false);
    expect(result.error).toContain("5MB");
  });

  it("accepts files under 5MB with valid type", () => {
    const result = validateFile({ size: 1024 * 1024, type: "image/jpeg" });
    expect(result.valid).toBe(true);
  });

  it("rejects invalid file types", () => {
    const result = validateFile({ size: 1024, type: "application/pdf" });
    expect(result.valid).toBe(false);
    expect(result.error).toContain("type");
  });

  it("accepts webp images", () => {
    const result = validateFile({ size: 1024, type: "image/webp" });
    expect(result.valid).toBe(true);
  });
});

describe("generateStorageKey", () => {
  it("generates key with folder prefix", () => {
    const key = generateStorageKey("dishes", "photo.jpg");
    expect(key).toMatch(/^dishes\/.*\.jpg$/);
  });

  it("generates unique keys for same filename", () => {
    const key1 = generateStorageKey("dishes", "photo.jpg");
    const key2 = generateStorageKey("dishes", "photo.jpg");
    expect(key1).not.toBe(key2);
  });
});
