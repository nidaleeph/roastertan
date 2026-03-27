import { describe, it, expect } from "vitest";
import { isAdmin, canAccessCustomerRoutes } from "@/modules/auth/helpers";

describe("auth helpers", () => {
  it("isAdmin returns true for ADMIN role", () => {
    expect(isAdmin({ role: "ADMIN" } as any)).toBe(true);
  });

  it("isAdmin returns false for CUSTOMER role", () => {
    expect(isAdmin({ role: "CUSTOMER" } as any)).toBe(false);
  });

  it("isAdmin returns false for null session", () => {
    expect(isAdmin(null)).toBe(false);
  });

  it("canAccessCustomerRoutes returns true for authenticated user", () => {
    expect(canAccessCustomerRoutes({ user: { id: "1" } } as any)).toBe(true);
  });

  it("canAccessCustomerRoutes returns false for null", () => {
    expect(canAccessCustomerRoutes(null)).toBe(false);
  });
});
