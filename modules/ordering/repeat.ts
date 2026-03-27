export async function getRepeatOrderItems(orderId: string, userId: string) {
  const { prisma } = await import("@/lib/prisma");
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { orderItems: { include: { dish: true } } } });
  if (!order || order.userId !== userId) throw new Error("Order not found");
  return order.orderItems.filter((item) => item.dish.available).map((item) => ({
    dishId: item.dishId, name: item.dish.name, price: Number(item.dish.price), quantity: item.quantity, imageUrl: item.dish.imageUrl,
  }));
}
