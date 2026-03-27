type ValidationResult = { valid: true } | { valid: false; error: string };

export function validateCommentInput(text: string): ValidationResult {
  if (!text || text.trim().length === 0) return { valid: false, error: "Comment text is required" };
  if (text.length > 500) return { valid: false, error: "Comment must be under 500 characters" };
  return { valid: true };
}

export async function createComment(data: { userId: string; dishId: string; text: string }) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.comment.create({
    data: { userId: data.userId, dishId: data.dishId, text: data.text.trim(), status: "PENDING" },
    include: { user: { select: { name: true, avatarUrl: true } } },
  });
}

export async function getApprovedComments(dishId: string) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.comment.findMany({
    where: { dishId, status: "APPROVED" },
    include: { user: { select: { name: true, avatarUrl: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getPendingComments() {
  const { prisma } = await import("@/lib/prisma");
  return prisma.comment.findMany({
    where: { status: "PENDING" },
    include: { user: { select: { name: true, email: true, avatarUrl: true } }, dish: { select: { name: true } } },
    orderBy: { createdAt: "asc" },
  });
}

export async function moderateComment(commentId: string, action: "APPROVED" | "REJECTED") {
  const { prisma } = await import("@/lib/prisma");
  return prisma.comment.update({ where: { id: commentId }, data: { status: action } });
}
