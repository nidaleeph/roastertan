type ValidationResult = { valid: true } | { valid: false; error: string };

const VALID_TYPES = ["INGREDIENT", "GAS", "MISC"];

export function validateExpenseInput(input: { description: string; amount: number; type: string }): ValidationResult {
  if (!input.description || input.description.trim().length === 0) return { valid: false, error: "Description required" };
  if (input.amount <= 0) return { valid: false, error: "Amount must be positive" };
  if (!VALID_TYPES.includes(input.type)) return { valid: false, error: "Invalid expense type" };
  return { valid: true };
}

export async function createExpense(data: { type: string; description: string; amount: number; date: Date; notes?: string }) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.expense.create({
    data: { type: data.type as any, description: data.description, amount: data.amount, date: data.date, notes: data.notes },
  });
}

export async function getExpenses(filters?: { type?: string; startDate?: Date; endDate?: Date }) {
  const { prisma } = await import("@/lib/prisma");
  const where: any = {};
  if (filters?.type) where.type = filters.type;
  if (filters?.startDate || filters?.endDate) {
    where.date = {};
    if (filters.startDate) where.date.gte = filters.startDate;
    if (filters.endDate) where.date.lte = filters.endDate;
  }
  return prisma.expense.findMany({ where, orderBy: { date: "desc" } });
}

export async function deleteExpense(id: string) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.expense.delete({ where: { id } });
}

export async function getExpenseSummary() {
  const { prisma } = await import("@/lib/prisma");
  const [byType, total] = await Promise.all([
    prisma.expense.groupBy({ by: ["type"], _sum: { amount: true } }),
    prisma.expense.aggregate({ _sum: { amount: true } }),
  ]);
  return {
    byType: byType.map((t) => ({ type: t.type, total: Number(t._sum.amount ?? 0) })),
    total: Number(total._sum.amount ?? 0),
  };
}
