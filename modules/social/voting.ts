export async function toggleVote(userId: string, dishId: string): Promise<{ voted: boolean }> {
  const { prisma } = await import("@/lib/prisma");
  const existing = await prisma.dishVote.findUnique({ where: { userId_dishId: { userId, dishId } } });
  if (existing) { await prisma.dishVote.delete({ where: { id: existing.id } }); return { voted: false }; }
  await prisma.dishVote.create({ data: { userId, dishId } });
  return { voted: true };
}

export async function getVoteCount(dishId: string): Promise<number> {
  const { prisma } = await import("@/lib/prisma");
  return prisma.dishVote.count({ where: { dishId } });
}

export async function getUserVotes(userId: string): Promise<string[]> {
  const { prisma } = await import("@/lib/prisma");
  const votes = await prisma.dishVote.findMany({ where: { userId }, select: { dishId: true } });
  return votes.map((v) => v.dishId);
}
