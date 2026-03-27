export function formatConversationPreview(text: string): string {
  if (text.length <= 100) return text;
  return text.substring(0, 100) + "...";
}

export function getTimeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

export async function getOrCreateConversation(customerId: string) {
  const { prisma } = await import("@/lib/prisma");
  const existing = await prisma.conversation.findFirst({
    where: { customerId },
    include: {
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
      customer: { select: { name: true, avatarUrl: true } },
    },
  });
  if (existing) return existing;
  return prisma.conversation.create({
    data: { customerId },
    include: { messages: true, customer: { select: { name: true, avatarUrl: true } } },
  });
}

export async function getAllConversations() {
  const { prisma } = await import("@/lib/prisma");
  return prisma.conversation.findMany({
    include: {
      customer: { select: { name: true, avatarUrl: true, email: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { lastMessageAt: "desc" },
  });
}
