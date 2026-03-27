import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { createExpense, getExpenses, deleteExpense, getExpenseSummary, validateExpenseInput } from "@/modules/expenses/expenses";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const type = request.nextUrl.searchParams.get("type") ?? undefined;
  const [expenses, summary] = await Promise.all([
    getExpenses({ type }), getExpenseSummary(),
  ]);
  return NextResponse.json({ expenses, summary });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json();
  const validation = validateExpenseInput({ description: body.description, amount: body.amount, type: body.type });
  if (!validation.valid) return NextResponse.json({ error: validation.error }, { status: 400 });

  const expense = await createExpense({
    type: body.type, description: body.description, amount: body.amount,
    date: body.date ? new Date(body.date) : new Date(), notes: body.notes,
  });
  return NextResponse.json(expense, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await request.json();
  await deleteExpense(id);
  return NextResponse.json({ deleted: true });
}
