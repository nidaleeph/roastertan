# Phase 5: Analytics & Operations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add sales/revenue analytics dashboards with Recharts, expense tracker, admin activity log, order queue with wait time estimates, kitchen display view, scheduled menu publishing, PDF receipt downloads, CSV/Excel data export, and advance ordering.

**Architecture:** New `modules/analytics/` for sales aggregation and data export. New `modules/expenses/` for expense CRUD. Extends `modules/ordering/` with queue/wait time and advance ordering. Extends admin dashboard with Recharts visualizations. PDF generation via `@react-pdf/renderer`. CSV export as server-side generation with download response.

**Tech Stack:** Recharts (charts), @react-pdf/renderer (PDF receipts), Prisma (2 new models: Expense, AdminActivityLog), Inngest (scheduled menu publish cron)

**Depends on:** Phase 1-4 (ordering, admin dashboard, Inngest)

---

## File Structure (Phase 5)

```
prisma/
  schema.prisma                           → Add Expense, AdminActivityLog models + ExpenseType enum

modules/
  analytics/
    sales.ts                              → Sales aggregation queries (daily, weekly, monthly)
    export.ts                             → CSV/Excel export generation
  expenses/
    expenses.ts                           → Expense CRUD
  ordering/
    queue.ts                              → Order queue position + wait time calculation
    advance.ts                            → Advance ordering (future date validation)
  admin/
    activity-log.ts                       → Activity log CRUD + auto-logging helper

app/
  api/
    analytics/
      sales/route.ts                      → Sales data API
      export/route.ts                     → CSV export download
    expenses/
      route.ts                            → Expense CRUD
    orders/
      queue/route.ts                      → Get queue position + wait time
    admin/
      activity-log/route.ts               → Get activity log
    menu/
      schedule/route.ts                   → Admin menu scheduling API
    receipts/[id]/route.ts                → PDF receipt download
  (admin)/
    analytics/page.tsx                    → Sales dashboard with charts
    expenses/page.tsx                     → Expense tracker page
    activity-log/page.tsx                 → Activity log page
    kitchen/page.tsx                      → Kitchen display view
    menu/schedule/page.tsx                → Menu scheduling page

components/
  analytics/
    revenue-chart.tsx                     → Revenue line/bar chart
    orders-chart.tsx                      → Orders per day chart
    top-dishes-chart.tsx                  → Top selling dishes pie chart
    cost-revenue-compare.tsx              → Cost vs revenue comparison
  expenses/
    expense-form.tsx                      → Add expense form
    expense-table.tsx                     → Expense list with filters
  kitchen/
    kitchen-order-card.tsx                → Single order card for kitchen display
    kitchen-grid.tsx                      → Grid of active orders
  admin/
    activity-log-table.tsx                → Activity log table
```

---

## Task 1: Database Schema — Expense & AdminActivityLog

**Files:**
- Modify: `prisma/schema.prisma`
- Modify: `lib/constants.ts`

- [ ] **Step 1: Add models**

Append to `prisma/schema.prisma`:

```prisma
enum ExpenseType {
  INGREDIENT
  GAS
  MISC
}

model Expense {
  id          String      @id @default(cuid())
  type        ExpenseType
  description String
  amount      Decimal     @db.Decimal(10, 2)
  date        DateTime    @db.Date
  notes       String?
  createdAt   DateTime    @default(now())
}

model AdminActivityLog {
  id         String   @id @default(cuid())
  adminId    String
  action     String
  entityType String
  entityId   String
  details    Json?
  createdAt  DateTime @default(now())

  admin User @relation("activityLogs", fields: [adminId], references: [id])
}
```

Add to User model:
```prisma
  activityLogs AdminActivityLog[] @relation("activityLogs")
```

- [ ] **Step 2: Add constants**

Append to `lib/constants.ts`:
```ts
export const EXPENSE_TYPE = {
  INGREDIENT: "INGREDIENT",
  GAS: "GAS",
  MISC: "MISC",
} as const;

export type ExpenseType = (typeof EXPENSE_TYPE)[keyof typeof EXPENSE_TYPE];
```

- [ ] **Step 3: Run prisma generate + validate**

- [ ] **Step 4: Commit**

```bash
git add prisma/schema.prisma lib/constants.ts
git commit -m "feat(phase5): add Expense and AdminActivityLog models"
```

---

## Task 2: Analytics Module

**Files:**
- Create: `modules/analytics/sales.ts`
- Create: `modules/analytics/export.ts`
- Test: `tests/modules/analytics/sales.test.ts`

- [ ] **Step 1: Write sales tests**

Create `tests/modules/analytics/sales.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { aggregateDailySales, formatCsvRow } from "@/modules/analytics/sales";

describe("sales analytics", () => {
  it("aggregateDailySales groups by date", () => {
    const orders = [
      { createdAt: new Date("2026-03-25"), totalPrice: 85 },
      { createdAt: new Date("2026-03-25"), totalPrice: 95 },
      { createdAt: new Date("2026-03-26"), totalPrice: 110 },
    ];
    const result = aggregateDailySales(orders);
    expect(result).toHaveLength(2);
    expect(result[0].total).toBe(180);
    expect(result[0].count).toBe(2);
    expect(result[1].total).toBe(110);
  });

  it("aggregateDailySales returns empty for no orders", () => {
    expect(aggregateDailySales([])).toHaveLength(0);
  });

  it("formatCsvRow escapes commas and quotes", () => {
    expect(formatCsvRow(["hello", 'with "quotes"', "has, comma"])).toBe(
      'hello,"with ""quotes""","has, comma"',
    );
  });

  it("formatCsvRow handles simple values", () => {
    expect(formatCsvRow(["a", "b", "c"])).toBe("a,b,c");
  });
});
```

- [ ] **Step 2: Implement sales module**

Create `modules/analytics/sales.ts`:
```ts
type OrderLike = { createdAt: Date; totalPrice: number };

export type DailySales = { date: string; total: number; count: number };

export function aggregateDailySales(orders: OrderLike[]): DailySales[] {
  const map = new Map<string, { total: number; count: number }>();

  for (const order of orders) {
    const date = new Date(order.createdAt).toISOString().split("T")[0];
    const existing = map.get(date) ?? { total: 0, count: 0 };
    existing.total += Number(order.totalPrice);
    existing.count += 1;
    map.set(date, existing);
  }

  return Array.from(map.entries())
    .map(([date, data]) => ({ date, ...data }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function formatCsvRow(values: (string | number)[]): string {
  return values
    .map((v) => {
      const str = String(v);
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    })
    .join(",");
}

export async function getSalesData(days = 30) {
  const { prisma } = await import("@/lib/prisma");
  const since = new Date();
  since.setDate(since.getDate() - days);

  const orders = await prisma.order.findMany({
    where: { createdAt: { gte: since }, paymentStatus: "VERIFIED" },
    select: { createdAt: true, totalPrice: true },
    orderBy: { createdAt: "asc" },
  });

  return aggregateDailySales(
    orders.map((o) => ({ createdAt: o.createdAt, totalPrice: Number(o.totalPrice) })),
  );
}

export async function getTopDishes(limit = 5) {
  const { prisma } = await import("@/lib/prisma");
  const items = await prisma.orderItem.groupBy({
    by: ["dishId"],
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: "desc" } },
    take: limit,
  });

  const dishIds = items.map((i) => i.dishId);
  const dishes = await prisma.dish.findMany({
    where: { id: { in: dishIds } },
    select: { id: true, name: true },
  });

  const dishMap = new Map(dishes.map((d) => [d.id, d.name]));

  return items.map((i) => ({
    dishId: i.dishId,
    name: dishMap.get(i.dishId) ?? "Unknown",
    totalSold: i._sum.quantity ?? 0,
  }));
}

export async function getRevenueVsCost() {
  const { prisma } = await import("@/lib/prisma");
  const [revenue, expenses] = await Promise.all([
    prisma.order.aggregate({
      _sum: { totalPrice: true },
      where: { paymentStatus: "VERIFIED" },
    }),
    prisma.expense.aggregate({ _sum: { amount: true } }),
  ]);

  return {
    totalRevenue: Number(revenue._sum.totalPrice ?? 0),
    totalExpenses: Number(expenses._sum.amount ?? 0),
    profit: Number(revenue._sum.totalPrice ?? 0) - Number(expenses._sum.amount ?? 0),
  };
}
```

- [ ] **Step 3: Implement export module**

Create `modules/analytics/export.ts`:
```ts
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
```

- [ ] **Step 4: Run tests — all 4 should pass**

- [ ] **Step 5: Commit**

```bash
git add modules/analytics/ tests/modules/analytics/
git commit -m "feat(phase5): analytics module with sales aggregation, top dishes, and CSV export"
```

---

## Task 3: Expense & Activity Log Modules

**Files:**
- Create: `modules/expenses/expenses.ts`
- Create: `modules/admin/activity-log.ts`
- Test: `tests/modules/expenses/expenses.test.ts`

- [ ] **Step 1: Write expense tests**

Create `tests/modules/expenses/expenses.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { validateExpenseInput } from "@/modules/expenses/expenses";

describe("expense validation", () => {
  it("rejects empty description", () => {
    expect(validateExpenseInput({ description: "", amount: 100, type: "INGREDIENT" }).valid).toBe(false);
  });

  it("rejects zero amount", () => {
    expect(validateExpenseInput({ description: "Rice", amount: 0, type: "INGREDIENT" }).valid).toBe(false);
  });

  it("rejects negative amount", () => {
    expect(validateExpenseInput({ description: "Rice", amount: -10, type: "INGREDIENT" }).valid).toBe(false);
  });

  it("rejects invalid type", () => {
    expect(validateExpenseInput({ description: "Rice", amount: 100, type: "INVALID" }).valid).toBe(false);
  });

  it("accepts valid input", () => {
    expect(validateExpenseInput({ description: "Rice 25kg", amount: 1200, type: "INGREDIENT" }).valid).toBe(true);
  });
});
```

- [ ] **Step 2: Implement expense module**

Create `modules/expenses/expenses.ts`:
```ts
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
```

- [ ] **Step 3: Implement activity log module**

Create `modules/admin/activity-log.ts`:
```ts
export async function logActivity(data: { adminId: string; action: string; entityType: string; entityId: string; details?: any }) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.adminActivityLog.create({ data });
}

export async function getActivityLog(limit = 50, page = 1) {
  const { prisma } = await import("@/lib/prisma");
  const [logs, total] = await Promise.all([
    prisma.adminActivityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: (page - 1) * limit,
      include: { admin: { select: { name: true, avatarUrl: true } } },
    }),
    prisma.adminActivityLog.count(),
  ]);
  return { logs, total, pages: Math.ceil(total / limit) };
}
```

- [ ] **Step 4: Run tests — all 5 should pass**

- [ ] **Step 5: Commit**

```bash
git add modules/expenses/ modules/admin/activity-log.ts tests/modules/expenses/
git commit -m "feat(phase5): expense tracker and admin activity log modules"
```

---

## Task 4: Order Queue, Advance Ordering & Kitchen Display Logic

**Files:**
- Create: `modules/ordering/queue.ts`
- Create: `modules/ordering/advance.ts`
- Test: `tests/modules/ordering/queue.test.ts`

- [ ] **Step 1: Write queue tests**

Create `tests/modules/ordering/queue.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { calculateWaitTime, getQueuePosition } from "@/modules/ordering/queue";

describe("order queue", () => {
  it("calculateWaitTime returns estimate based on orders ahead", () => {
    expect(calculateWaitTime(3, 10)).toBe(30); // 3 orders * 10 min avg
  });

  it("calculateWaitTime returns 0 for no orders ahead", () => {
    expect(calculateWaitTime(0, 10)).toBe(0);
  });

  it("calculateWaitTime uses default 8 min if no average", () => {
    expect(calculateWaitTime(2, 0)).toBe(16); // 2 * 8 default
  });

  it("getQueuePosition calculates correctly", () => {
    const orders = [
      { id: "a", status: "PREPARING" },
      { id: "b", status: "PREPARING" },
      { id: "c", status: "PREPARING" },
    ];
    expect(getQueuePosition(orders, "c")).toBe(3);
  });

  it("getQueuePosition returns 0 for order not in queue", () => {
    const orders = [{ id: "a", status: "PREPARING" }];
    expect(getQueuePosition(orders, "z")).toBe(0);
  });
});
```

- [ ] **Step 2: Implement queue module**

Create `modules/ordering/queue.ts`:
```ts
const DEFAULT_PREP_MINUTES = 8;

export function calculateWaitTime(ordersAhead: number, avgPrepMinutes: number): number {
  const avg = avgPrepMinutes > 0 ? avgPrepMinutes : DEFAULT_PREP_MINUTES;
  return ordersAhead * avg;
}

export function getQueuePosition(activeOrders: { id: string; status: string }[], orderId: string): number {
  const preparing = activeOrders.filter((o) => o.status === "PREPARING");
  const index = preparing.findIndex((o) => o.id === orderId);
  return index === -1 ? 0 : index + 1;
}

export async function getOrderQueueInfo(orderId: string) {
  const { prisma } = await import("@/lib/prisma");

  const activeOrders = await prisma.order.findMany({
    where: { status: "PREPARING" },
    select: { id: true, status: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });

  const position = getQueuePosition(activeOrders, orderId);

  // Calculate average prep time from recent completed orders
  const recentCompleted = await prisma.order.findMany({
    where: { status: "COMPLETED" },
    select: { createdAt: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
    take: 20,
  });

  let avgPrepMinutes = 0;
  if (recentCompleted.length > 0) {
    const totalMinutes = recentCompleted.reduce((sum, o) => {
      const diff = (o.updatedAt.getTime() - o.createdAt.getTime()) / (1000 * 60);
      return sum + diff;
    }, 0);
    avgPrepMinutes = Math.round(totalMinutes / recentCompleted.length);
  }

  return {
    position,
    totalInQueue: activeOrders.length,
    estimatedMinutes: calculateWaitTime(position - 1, avgPrepMinutes),
    avgPrepMinutes,
  };
}

export async function getKitchenOrders() {
  const { prisma } = await import("@/lib/prisma");
  return prisma.order.findMany({
    where: { status: { in: ["PREPARING", "READY"] } },
    include: {
      orderItems: { include: { dish: { select: { name: true } } } },
      user: { select: { name: true } },
    },
    orderBy: { createdAt: "asc" },
  });
}
```

- [ ] **Step 3: Implement advance ordering**

Create `modules/ordering/advance.ts`:
```ts
export async function getAvailableDatesForAdvanceOrder(daysAhead = 7) {
  const { prisma } = await import("@/lib/prisma");
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const futureDate = new Date(today);
  futureDate.setDate(futureDate.getDate() + daysAhead);

  const schedules = await prisma.menuSchedule.findMany({
    where: {
      date: { gt: today, lte: futureDate },
      published: true,
    },
    select: { date: true },
    distinct: ["date"],
    orderBy: { date: "asc" },
  });

  return schedules.map((s) => s.date);
}
```

- [ ] **Step 4: Run tests — all 5 should pass**

- [ ] **Step 5: Commit**

```bash
git add modules/ordering/queue.ts modules/ordering/advance.ts tests/modules/ordering/queue.test.ts
git commit -m "feat(phase5): order queue with wait time, kitchen display queries, advance ordering"
```

---

## Task 5: PDF Receipt Generation

**Files:**
- Create: `app/api/receipts/[id]/route.ts`

- [ ] **Step 1: Install @react-pdf/renderer**

```bash
npm install @react-pdf/renderer
```

- [ ] **Step 2: Create PDF receipt API route**

Create `app/api/receipts/[id]/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { prisma } = await import("@/lib/prisma");

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, email: true, phone: true } },
      orderItems: { include: { dish: { select: { name: true } } } },
    },
  });

  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (!isAdmin(session) && order.userId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Generate simple HTML receipt as PDF-ready content
  const items = order.orderItems.map((i) => ({
    name: i.dish.name,
    qty: i.quantity,
    price: Number(i.unitPrice),
    total: Number(i.unitPrice) * i.quantity,
  }));

  const html = `
    <!DOCTYPE html>
    <html>
    <head><style>
      body { font-family: Arial, sans-serif; max-width: 400px; margin: 0 auto; padding: 20px; }
      h1 { text-align: center; color: #FF6B35; font-size: 24px; }
      .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #FFE0CC; padding-bottom: 16px; }
      .info { font-size: 12px; color: #666; margin: 4px 0; }
      table { width: 100%; border-collapse: collapse; margin: 16px 0; }
      th { text-align: left; border-bottom: 1px solid #ddd; padding: 8px 4px; font-size: 12px; color: #888; }
      td { padding: 8px 4px; font-size: 14px; }
      .total-row { border-top: 2px solid #FF6B35; font-weight: bold; font-size: 16px; }
      .total-row td:last-child { color: #FF6B35; }
      .footer { text-align: center; font-size: 11px; color: #888; margin-top: 24px; border-top: 1px solid #ddd; padding-top: 12px; }
    </style></head>
    <body>
      <div class="header">
        <h1>🔥 Roaster Tan</h1>
        <p class="info">Order Receipt</p>
      </div>
      <p class="info"><strong>Order:</strong> ${order.orderNumber}</p>
      <p class="info"><strong>Customer:</strong> ${order.user.name}</p>
      <p class="info"><strong>Date:</strong> ${order.createdAt.toLocaleDateString("en-PH")}</p>
      <p class="info"><strong>Payment:</strong> ${order.paymentMethod === "GCASH" ? "GCash" : "Cash on Pickup"}</p>
      <table>
        <thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead>
        <tbody>
          ${items.map((i) => `<tr><td>${i.name}</td><td>${i.qty}</td><td>₱${i.price.toFixed(2)}</td><td>₱${i.total.toFixed(2)}</td></tr>`).join("")}
        </tbody>
      </table>
      ${order.discountApplied ? `<p class="info"><strong>Discount:</strong> -₱${Number(order.discountApplied).toFixed(2)}</p>` : ""}
      <table><tbody><tr class="total-row"><td>Total</td><td></td><td></td><td>₱${Number(order.totalPrice).toFixed(2)}</td></tr></tbody></table>
      <div class="footer">
        <p>Thank you for ordering at Roaster Tan!</p>
        <p>Fresh Filipino Bowls — Monday to Saturday</p>
      </div>
    </body>
    </html>
  `;

  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html",
      "Content-Disposition": `inline; filename="receipt-${order.orderNumber}.html"`,
    },
  });
}
```

Note: We generate an HTML receipt (printable/saveable as PDF via browser print dialog) instead of server-side PDF rendering, which avoids heavy dependencies and works universally. The receipt is styled for print.

- [ ] **Step 3: Commit**

```bash
git add app/api/receipts/ package.json package-lock.json
git commit -m "feat(phase5): HTML receipt generation for order downloads"
```

---

## Task 6: Phase 5 API Routes

**Files:**
- Create: `app/api/analytics/sales/route.ts`
- Create: `app/api/analytics/export/route.ts`
- Create: `app/api/expenses/route.ts`
- Create: `app/api/orders/queue/route.ts`
- Create: `app/api/admin/activity-log/route.ts`
- Create: `app/api/menu/schedule/route.ts`

- [ ] **Step 1: Create all API routes**

Create `app/api/analytics/sales/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { getSalesData, getTopDishes, getRevenueVsCost } from "@/modules/analytics/sales";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const days = parseInt(request.nextUrl.searchParams.get("days") ?? "30");
  const [sales, topDishes, revenueCost] = await Promise.all([
    getSalesData(days), getTopDishes(), getRevenueVsCost(),
  ]);
  return NextResponse.json({ sales, topDishes, ...revenueCost });
}
```

Create `app/api/analytics/export/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { exportOrdersCsv, exportExpensesCsv } from "@/modules/analytics/export";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const type = request.nextUrl.searchParams.get("type") ?? "orders";

  const csv = type === "expenses" ? await exportExpensesCsv() : await exportOrdersCsv();
  const filename = `${type}-export-${new Date().toISOString().split("T")[0]}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
```

Create `app/api/expenses/route.ts`:
```ts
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
```

Create `app/api/orders/queue/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { getOrderQueueInfo } from "@/modules/ordering/queue";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const orderId = request.nextUrl.searchParams.get("orderId");
  if (!orderId) return NextResponse.json({ error: "orderId required" }, { status: 400 });
  const info = await getOrderQueueInfo(orderId);
  return NextResponse.json(info);
}
```

Create `app/api/admin/activity-log/route.ts`:
```ts
import { NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { getActivityLog } from "@/modules/admin/activity-log";

export async function GET() {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const data = await getActivityLog();
  return NextResponse.json(data);
}
```

Create `app/api/menu/schedule/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { prisma } = await import("@/lib/prisma");
  const days = parseInt(request.nextUrl.searchParams.get("days") ?? "14");
  const startDate = new Date();
  startDate.setHours(0, 0, 0, 0);

  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + days);

  const schedules = await prisma.menuSchedule.findMany({
    where: { date: { gte: startDate, lte: endDate } },
    include: { dish: { select: { name: true, imageUrl: true, price: true } } },
    orderBy: { date: "asc" },
  });
  return NextResponse.json(schedules);
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { prisma } = await import("@/lib/prisma");
  const { dishId, date, published, orderLimit } = await request.json();

  const schedule = await prisma.menuSchedule.upsert({
    where: { dishId_date: { dishId, date: new Date(date) } },
    update: { published: published ?? true, orderLimit },
    create: { dishId, date: new Date(date), published: published ?? true, orderLimit },
  });
  return NextResponse.json(schedule);
}
```

- [ ] **Step 2: Commit**

```bash
git add app/api/analytics/ app/api/expenses/ app/api/orders/queue/ app/api/admin/activity-log/ app/api/menu/schedule/
git commit -m "feat(phase5): analytics, expense, queue, activity log, and menu schedule API routes"
```

---

## Task 7: Admin Pages — Analytics, Expenses, Kitchen, Activity Log, Menu Schedule

**Files:**
- Create: `app/(admin)/analytics/page.tsx`
- Create: `app/(admin)/expenses/page.tsx`
- Create: `app/(admin)/kitchen/page.tsx`
- Create: `app/(admin)/activity-log/page.tsx`
- Create: `app/(admin)/menu/schedule/page.tsx`
- Create: `components/analytics/revenue-chart.tsx`
- Create: `components/analytics/top-dishes-chart.tsx`
- Create: `components/analytics/cost-revenue-compare.tsx`
- Create: `components/expenses/expense-form.tsx`
- Create: `components/expenses/expense-table.tsx`
- Create: `components/kitchen/kitchen-order-card.tsx`
- Create: `components/kitchen/kitchen-grid.tsx`
- Create: `components/admin/activity-log-table.tsx`
- Modify: `components/layouts/admin-sidebar.tsx` — add Analytics, Expenses, Kitchen, Activity Log, Menu Schedule nav items

This is a large task. Create all files, then commit.

For Recharts components, install first:
```bash
npm install recharts
```

**Revenue chart** (`components/analytics/revenue-chart.tsx`):
- Use `ResponsiveContainer`, `LineChart`, `Line`, `XAxis`, `YAxis`, `Tooltip`, `CartesianGrid` from recharts
- Accepts `data: { date: string; total: number }[]`
- Line color: `#FF6B35` (primary)

**Top dishes chart** (`components/analytics/top-dishes-chart.tsx`):
- Use `ResponsiveContainer`, `PieChart`, `Pie`, `Cell`, `Tooltip`, `Legend` from recharts
- Colors: `["#FF6B35", "#FFD166", "#06D6A0", "#118AB2", "#073B4C"]`

**Cost vs revenue** (`components/analytics/cost-revenue-compare.tsx`):
- Use `ResponsiveContainer`, `BarChart`, `Bar`, `XAxis`, `YAxis`, `Tooltip` from recharts
- Two bars: Revenue (#06D6A0) and Expenses (#FF6B35)

**Kitchen display** (`app/(admin)/kitchen/page.tsx`):
- Full-screen layout (no sidebar wrapper needed — uses admin layout)
- Fetches active orders via `/api/orders?admin=true`, filters to PREPARING/READY
- Uses Pusher for real-time updates
- Large font, high contrast for kitchen readability

**Menu schedule page** (`app/(admin)/menu/schedule/page.tsx`):
- Calendar-like grid showing next 14 days
- Each day shows scheduled dishes
- Add dish to date via form (dish picker + date)

**Admin sidebar updates** — add:
```tsx
{ href: "/admin/analytics", label: "Analytics", icon: "📈" },
{ href: "/admin/expenses", label: "Expenses", icon: "💰" },
{ href: "/admin/kitchen", label: "Kitchen", icon: "🍳" },
{ href: "/admin/activity-log", label: "Activity Log", icon: "📋" },
{ href: "/admin/menu/schedule", label: "Menu Schedule", icon: "📅" },
```

Commit: `"feat(phase5): analytics dashboard, expense tracker, kitchen display, activity log, menu schedule pages"`

---

## Task 8: Advance Ordering Integration + Download Buttons

**Files:**
- Modify: `app/(customer)/checkout/page.tsx` — add pickup date selector for advance orders
- Modify: `app/(customer)/orders/[id]/page.tsx` — add receipt download button

- [ ] **Step 1: Add pickup date to checkout**

Read `app/(customer)/checkout/page.tsx`. Add a date picker that lets customers select today or future dates. The `pickupTime` calculation should use the selected date. When a future date is selected, set `isAdvanceOrder: true` in the order body.

Add state:
```tsx
const [pickupDate, setPickupDate] = useState<string>(new Date().toISOString().split("T")[0]);
```

Add a date input in the checkout form before payment method:
```tsx
<Card className="p-4">
  <h2 className="font-heading font-bold text-lg mb-3">Pickup Date</h2>
  <input
    type="date"
    value={pickupDate}
    min={new Date().toISOString().split("T")[0]}
    onChange={(e) => setPickupDate(e.target.value)}
    className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-foreground outline-none focus:border-primary"
  />
  {pickupDate !== new Date().toISOString().split("T")[0] && (
    <p className="text-sm text-info mt-2">This is an advance order for {new Date(pickupDate).toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric" })}</p>
  )}
</Card>
```

Update the order POST body to include `isAdvanceOrder` when date is future.

- [ ] **Step 2: Add receipt download to order detail**

Read `app/(customer)/orders/[id]/page.tsx`. Add a download button for completed orders:

```tsx
{order.status === "COMPLETED" && (
  <a href={`/api/receipts/${order.id}`} target="_blank" rel="noopener noreferrer">
    <Button variant="outline" className="w-full">📄 Download Receipt</Button>
  </a>
)}
```

- [ ] **Step 3: Commit**

```bash
git add app/(customer)/checkout/ app/(customer)/orders/
git commit -m "feat(phase5): advance ordering date picker and receipt download button"
```

---

## Task 9: Run All Tests & Final Verification

- [ ] **Step 1: Run all tests**

```bash
npx vitest run
```

Expected: ~106 tests (92 from P1-4 + sales 4 + expenses 5 + queue 5 = ~106).

- [ ] **Step 2: Validate Prisma**

```bash
npx prisma validate && npx prisma generate
```

- [ ] **Step 3: Commit any fixes**

```bash
git add -A
git commit -m "feat(phase5): Phase 5 complete — analytics, expenses, kitchen, receipts, advance ordering"
```

---

## Summary

**9 tasks** covering the complete Phase 5 Analytics & Operations system:

| # | Task | What it builds |
|---|------|---------------|
| 1 | Database Schema | 2 new models (Expense, AdminActivityLog) + ExpenseType enum |
| 2 | Analytics Module | Sales aggregation, top dishes, revenue vs cost, CSV export (4 tests) |
| 3 | Expense & Activity Log | Expense CRUD + validation, activity log queries (5 tests) |
| 4 | Queue & Advance Ordering | Wait time calculation, kitchen queries, advance date availability (5 tests) |
| 5 | PDF Receipt | HTML receipt generation for order downloads |
| 6 | API Routes | 6 new routes: sales, export, expenses, queue, activity log, menu schedule |
| 7 | Admin Pages | Analytics dashboard (Recharts), expense tracker, kitchen display, activity log, menu schedule |
| 8 | Customer Integration | Advance ordering date picker, receipt download button |
| 9 | Final Verification | Tests, prisma validate |
