import { describe, it, expect } from "vitest";
import { isBusinessOpen, getDayAbbreviation } from "@/modules/menu/config";

describe("business config helpers", () => {
  it("getDayAbbreviation returns correct abbreviation", () => {
    expect(getDayAbbreviation(1)).toBe("MON");
    expect(getDayAbbreviation(6)).toBe("SAT");
    expect(getDayAbbreviation(0)).toBe("SUN");
  });

  it("isBusinessOpen returns true during open hours on open days", () => {
    const config = {
      openDays: ["MON", "TUE", "WED", "THU", "FRI", "SAT"],
      openTime: "08:00",
      closeTime: "18:00",
      maintenanceMode: false,
    };
    const date = new Date("2026-03-23T10:00:00");
    expect(isBusinessOpen(config, date)).toBe(true);
  });

  it("isBusinessOpen returns false on Sunday", () => {
    const config = {
      openDays: ["MON", "TUE", "WED", "THU", "FRI", "SAT"],
      openTime: "08:00",
      closeTime: "18:00",
      maintenanceMode: false,
    };
    const date = new Date("2026-03-22T10:00:00");
    expect(isBusinessOpen(config, date)).toBe(false);
  });

  it("isBusinessOpen returns false during maintenance", () => {
    const config = {
      openDays: ["MON"],
      openTime: "08:00",
      closeTime: "18:00",
      maintenanceMode: true,
    };
    const date = new Date("2026-03-23T10:00:00");
    expect(isBusinessOpen(config, date)).toBe(false);
  });

  it("isBusinessOpen returns false before open time", () => {
    const config = {
      openDays: ["MON"],
      openTime: "08:00",
      closeTime: "18:00",
      maintenanceMode: false,
    };
    const date = new Date("2026-03-23T07:30:00");
    expect(isBusinessOpen(config, date)).toBe(false);
  });
});
