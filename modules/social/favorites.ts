export function isFavorited(favorites: { dishId: string }[], dishId: string): boolean {
  return favorites.some((f) => f.dishId === dishId);
}

export async function toggleFavorite(userId: string, dishId: string): Promise<{ favorited: boolean }> {
  const { prisma } = await import("@/lib/prisma");
  const existing = await prisma.favorite.findUnique({ where: { userId_dishId: { userId, dishId } } });
  if (existing) { await prisma.favorite.delete({ where: { id: existing.id } }); return { favorited: false }; }
  await prisma.favorite.create({ data: { userId, dishId } });
  return { favorited: true };
}

export async function getUserFavorites(userId: string) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.favorite.findMany({ where: { userId }, include: { dish: true }, orderBy: { createdAt: "desc" } });
}
