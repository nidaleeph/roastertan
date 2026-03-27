type RatingLike = { rating: number };
type ValidationResult = { valid: true } | { valid: false; error: string };

export function calculateAverageRating(reviews: RatingLike[]): number {
  if (reviews.length === 0) return 0;
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  return Math.round((sum / reviews.length) * 10) / 10;
}

export function validateReviewInput(input: { rating: number; text: string }): ValidationResult {
  if (input.rating < 1 || input.rating > 5) return { valid: false, error: "Rating must be between 1 and 5" };
  if (!input.text || input.text.trim().length === 0) return { valid: false, error: "Review text is required" };
  return { valid: true };
}

export async function createReview(data: {
  userId: string; dishId: string; orderId: string; rating: number; text: string; photoUrl?: string;
}) {
  const { prisma } = await import("@/lib/prisma");
  const order = await prisma.order.findUnique({ where: { id: data.orderId }, include: { orderItems: true } });
  if (!order || order.userId !== data.userId) throw new Error("Order not found");
  if (order.status !== "COMPLETED") throw new Error("Can only review completed orders");
  const hasDish = order.orderItems.some((item) => item.dishId === data.dishId);
  if (!hasDish) throw new Error("This dish was not part of your order");
  const existing = await prisma.review.findUnique({ where: { userId_orderId: { userId: data.userId, orderId: data.orderId } } });
  if (existing) throw new Error("You already reviewed this order");

  return prisma.review.create({
    data: { userId: data.userId, dishId: data.dishId, orderId: data.orderId, rating: data.rating, text: data.text, photoUrl: data.photoUrl },
    include: { user: { select: { name: true, avatarUrl: true } } },
  });
}

export async function getReviewsForDish(dishId: string) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.review.findMany({
    where: { dishId }, include: { user: { select: { name: true, avatarUrl: true } } }, orderBy: { createdAt: "desc" },
  });
}

export async function getDishRatingStats(dishId: string) {
  const { prisma } = await import("@/lib/prisma");
  const reviews = await prisma.review.findMany({ where: { dishId }, select: { rating: true } });
  return { average: calculateAverageRating(reviews), count: reviews.length };
}
