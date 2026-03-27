const DAY_NAMES = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;

type BusinessConfigLike = {
  openDays: string[];
  openTime: string;
  closeTime: string;
  maintenanceMode: boolean;
};

export function getDayAbbreviation(dayIndex: number): string {
  return DAY_NAMES[dayIndex];
}

export function isBusinessOpen(
  config: BusinessConfigLike,
  now: Date = new Date(),
): boolean {
  if (config.maintenanceMode) return false;

  const day = getDayAbbreviation(now.getDay());
  if (!config.openDays.includes(day)) return false;

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const [openH, openM] = config.openTime.split(":").map(Number);
  const [closeH, closeM] = config.closeTime.split(":").map(Number);
  const openMinutes = openH * 60 + openM;
  const closeMinutes = closeH * 60 + closeM;

  return currentMinutes >= openMinutes && currentMinutes < closeMinutes;
}

export async function getBusinessConfig() {
  const { prisma } = await import("@/lib/prisma");
  const config = await prisma.businessConfig.findFirst();
  if (!config) throw new Error("BusinessConfig not found. Run seed.");
  return config;
}
