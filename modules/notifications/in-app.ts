export async function getNotifications(userId: string, limit = 20) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: limit });
}

export async function getUnreadCount(userId: string): Promise<number> {
  const { prisma } = await import("@/lib/prisma");
  return prisma.notification.count({ where: { userId, read: false } });
}

export async function markAllRead(userId: string): Promise<void> {
  const { prisma } = await import("@/lib/prisma");
  await prisma.notification.updateMany({ where: { userId, read: false }, data: { read: true } });
}

export async function markRead(notificationId: string): Promise<void> {
  const { prisma } = await import("@/lib/prisma");
  await prisma.notification.update({ where: { id: notificationId }, data: { read: true } });
}
