export type VoucherLike = {
  discountPercent: number | null;
  discountAmount: number | null;
  freeMeal: boolean;
};

export function generateVoucherCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function calculateDiscount(voucher: VoucherLike, orderTotal: number): number {
  if (voucher.freeMeal) return orderTotal;
  if (voucher.discountPercent) {
    return Math.min(orderTotal, Math.round(orderTotal * voucher.discountPercent / 100));
  }
  if (voucher.discountAmount) {
    return Math.min(orderTotal, Number(voucher.discountAmount));
  }
  return 0;
}

export function isVoucherValid(voucher: {
  active: boolean;
  expiresAt: Date | null;
  maxUses: number | null;
  usedCount: number;
}): boolean {
  if (!voucher.active) return false;
  if (voucher.expiresAt && new Date(voucher.expiresAt) < new Date()) return false;
  if (voucher.maxUses !== null && voucher.usedCount >= voucher.maxUses) return false;
  return true;
}

export async function createVoucher(data: {
  type: string;
  discountPercent?: number;
  discountAmount?: number;
  freeMeal?: boolean;
  maxUses?: number;
  userId?: string;
  expiresAt?: Date;
}) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.voucher.create({
    data: {
      code: generateVoucherCode(),
      type: data.type as any,
      discountPercent: data.discountPercent ?? null,
      discountAmount: data.discountAmount ?? null,
      freeMeal: data.freeMeal ?? false,
      maxUses: data.maxUses ?? null,
      userId: data.userId ?? null,
      expiresAt: data.expiresAt ?? null,
      active: true,
    },
  });
}

export async function getVoucherByCode(code: string) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.voucher.findUnique({ where: { code } });
}

export async function redeemVoucher(voucherId: string) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.voucher.update({
    where: { id: voucherId },
    data: { usedCount: { increment: 1 } },
  });
}

export async function getUserVouchers(userId: string) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.voucher.findMany({
    where: {
      OR: [
        { userId },
        { userId: null }, // Global vouchers
      ],
      active: true,
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getAllVouchers() {
  const { prisma } = await import("@/lib/prisma");
  return prisma.voucher.findMany({
    include: { user: { select: { name: true, email: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function deactivateVoucher(id: string) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.voucher.update({ where: { id }, data: { active: false } });
}
