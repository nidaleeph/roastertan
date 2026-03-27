export async function getAllDishes() {
  const { prisma } = await import("@/lib/prisma");
  return prisma.dish.findMany({ orderBy: { createdAt: "desc" } });
}

export async function getDishById(id: string) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.dish.findUnique({ where: { id } });
}

export async function createDish(data: {
  name: string;
  description: string;
  imageUrl: string;
  price: number;
  costPrice: number;
  ingredients: string;
  tags: string[];
  orderLimit?: number;
}) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.dish.create({ data });
}

export async function updateDish(
  id: string,
  data: Partial<{
    name: string;
    description: string;
    imageUrl: string;
    price: number;
    costPrice: number;
    ingredients: string;
    tags: string[];
    orderLimit: number | null;
    available: boolean;
  }>,
) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.dish.update({ where: { id }, data });
}

export async function deleteDish(id: string) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.dish.delete({ where: { id } });
}
