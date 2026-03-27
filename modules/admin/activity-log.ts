export async function logActivity(data: { adminId: string; action: string; entityType: string; entityId: string; details?: any }) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.adminActivityLog.create({ data });
}

export async function getActivityLog(limit = 50, page = 1) {
  const { prisma } = await import("@/lib/prisma");
  const [logs, total] = await Promise.all([
    prisma.adminActivityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: (page - 1) * limit,
      include: { admin: { select: { name: true, avatarUrl: true } } },
    }),
    prisma.adminActivityLog.count(),
  ]);
  return { logs, total, pages: Math.ceil(total / limit) };
}
