import { describe, it, expect } from "vitest";
import { getTemplate, getAllTemplateNames } from "@/modules/email/templates";

describe("email template registry", () => {
  it("returns template for registration-welcome", () => {
    const tmpl = getTemplate("registration-welcome");
    expect(tmpl).toBeDefined();
    expect(tmpl!.subject).toContain("Welcome");
    expect(tmpl!.category).toBe("auth");
  });

  it("returns template for order-confirmation", () => {
    const tmpl = getTemplate("order-confirmation");
    expect(tmpl).toBeDefined();
    expect(tmpl!.category).toBe("order");
  });

  it("returns undefined for unknown template", () => {
    expect(getTemplate("nonexistent")).toBeUndefined();
  });

  it("getAllTemplateNames returns all registered templates", () => {
    const names = getAllTemplateNames();
    expect(names).toContain("registration-welcome");
    expect(names).toContain("order-confirmation");
    expect(names).toContain("order-ready");
    expect(names).toContain("order-cancelled");
    expect(names).toContain("email-verification");
    expect(names.length).toBeGreaterThanOrEqual(5);
  });
});
