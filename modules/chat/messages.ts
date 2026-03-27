export async function getMessages(conversationId: string, limit = 50) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.chatMessage.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
    take: limit,
    include: { sender: { select: { name: true, role: true, avatarUrl: true } } },
  });
}

export async function sendMessage(data: {
  conversationId: string;
  senderId: string;
  text: string;
  senderRole: string;
}) {
  const { prisma } = await import("@/lib/prisma");
  const { getPusher } = await import("@/modules/notifications/pusher");

  const message = await prisma.chatMessage.create({
    data: { conversationId: data.conversationId, senderId: data.senderId, text: data.text },
    include: { sender: { select: { name: true, role: true, avatarUrl: true } } },
  });

  const updateData: any = { lastMessageAt: new Date() };
  if (data.senderRole === "CUSTOMER") {
    updateData.unreadByAdmin = { increment: 1 };
  } else {
    updateData.unreadByCustomer = { increment: 1 };
  }
  await prisma.conversation.update({ where: { id: data.conversationId }, data: updateData });

  const pusher = getPusher();
  await pusher.trigger(`chat-${data.conversationId}`, "new-message", {
    id: message.id, text: message.text, senderId: message.senderId,
    sender: message.sender, createdAt: message.createdAt,
  });
  await pusher.trigger("admin-chat", "message-received", {
    conversationId: data.conversationId, preview: data.text.substring(0, 100),
  });

  return message;
}

export async function markConversationRead(conversationId: string, readerRole: string) {
  const { prisma } = await import("@/lib/prisma");
  const updateData: any = {};
  if (readerRole === "ADMIN") { updateData.unreadByAdmin = 0; }
  else { updateData.unreadByCustomer = 0; }
  await prisma.conversation.update({ where: { id: conversationId }, data: updateData });
  await prisma.chatMessage.updateMany({
    where: { conversationId, read: false, sender: { role: readerRole === "ADMIN" ? "CUSTOMER" : "ADMIN" } },
    data: { read: true },
  });
}
