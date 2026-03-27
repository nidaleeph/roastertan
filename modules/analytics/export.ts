import { formatCsvRow } from "./sales";

export async function exportOrdersCsv() {
  const { prisma } = await import("@/lib/prisma");
  const orders = await prisma.order.findMany({
    include: {
      user: { select: { name: true, email: true } },
      orderItems: { include: { dish: { select: { name: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });

  const header = formatCsvRow([
    "Order Number", "Customer", "Email", "Items", "Total", "Payment", "Status", "Date",
  ]);

  const rows = orders.map((o) =>
    formatCsvRow([
      o.orderNumber,
      o.user.name,
      o.user.email,
      o.orderItems.map((i) => `${i.quantity}x ${i.dish.name}`).join("; "),
      Number(o.totalPrice),
      o.paymentMethod,
      o.status,
      o.createdAt.toISOString(),
    ]),
  );

  return [header, ...rows].join("\n");
}

export async function exportExpensesCsv() {
  const { prisma } = await import("@/lib/prisma");
  const expenses = await prisma.expense.findMany({ orderBy: { date: "desc" } });

  const header = formatCsvRow(["Type", "Description", "Amount", "Date", "Notes"]);
  const rows = expenses.map((e) =>
    formatCsvRow([e.type, e.description, Number(e.amount), e.date.toISOString().split("T")[0], e.notes ?? ""]),
  );

  return [header, ...rows].join("\n");
}
