# Phase 4: Loyalty & Promos Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a loyalty engine (5th order discount, consecutive day streaks, weekly reset), voucher system (create, track, redeem), first-order 20% discount, referral voucher rewards, promo management admin dashboard, and loyalty progress visualization on the customer dashboard.

**Architecture:** New `modules/loyalty/` handles loyalty point calculations, streak tracking, and voucher generation. Inngest processes loyalty updates on `order/completed` events and runs a weekly Monday cron for resets. Vouchers integrate into the existing checkout flow via discount application. The Order model already has `discountApplied` and `voucherId` (to be added) fields.

**Tech Stack:** Prisma (2 new models: Loyalty, Voucher), Inngest (loyalty events + weekly cron), existing email system (promo/loyalty email templates)

**Depends on:** Phase 1 (ordering, checkout), Phase 2 (Inngest, email), Phase 3 (referrals)

---

## File Structure (Phase 4)

```
prisma/
  schema.prisma                           → Add Loyalty, Voucher models + VoucherType enum

modules/
  loyalty/
    engine.ts                             → Loyalty calculation logic (streaks, milestones)
    vouchers.ts                           → Voucher CRUD, validation, redemption
    progress.ts                           → Loyalty progress data for dashboard display

emails/
  promo-notification.tsx                  → Voucher/promo email template
  loyalty-milestone.tsx                   → Loyalty milestone celebration email

inngest/
  functions/
    loyalty-events.ts                     → Process loyalty on order.completed + registration
    loyalty-cron.ts                       → Weekly Monday reset cron job

app/
  api/
    vouchers/
      route.ts                            → Validate/apply voucher (customer), CRUD (admin)
      [code]/route.ts                     → Get voucher by code
    loyalty/
      route.ts                            → Get loyalty progress
    admin/
      promos/route.ts                     → Admin promo/voucher management
  (customer)/
    loyalty/page.tsx                      → Loyalty progress page
  (admin)/
    promos/page.tsx                       → Promo/voucher management page

components/
  loyalty/
    loyalty-progress.tsx                  → Visual progress card (orders, streaks, milestones)
    loyalty-stats.tsx                     → Stats summary (total orders, current streak, etc.)
    voucher-card.tsx                      → Single voucher display
    voucher-list.tsx                      → Customer's available vouchers
  admin/
    voucher-form.tsx                      → Create custom voucher form
    promo-table.tsx                       → All vouchers table with filters
```

---

## Task 1: Database Schema — Loyalty & Voucher Models

**Files:**
- Modify: `prisma/schema.prisma`
- Modify: `lib/constants.ts`

- [ ] **Step 1: Add VoucherType enum and models**

Append to `prisma/schema.prisma` after Referral model:

```prisma
enum VoucherType {
  FIRST_ORDER
  FIFTH_ORDER
  STREAK
  REFERRAL
  CUSTOM
}

model Loyalty {
  id              String    @id @default(cuid())
  userId          String    @unique
  totalOrders     Int       @default(0)
  weeklyOrders    Int       @default(0)
  consecutiveDays Int       @default(0)
  lastOrderDate   DateTime?
  weekResetDate   DateTime  @default(now())
  freeMealsClaimed Int      @default(0)
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  user User @relation("loyalty", fields: [userId], references: [id])
}

model Voucher {
  id              String      @id @default(cuid())
  code            String      @unique
  type            VoucherType
  discountPercent Int?
  discountAmount  Decimal?    @db.Decimal(10, 2)
  freeMeal        Boolean     @default(false)
  maxUses         Int?
  usedCount       Int         @default(0)
  userId          String?
  expiresAt       DateTime?
  active          Boolean     @default(true)
  createdAt       DateTime    @default(now())

  user   User?   @relation("vouchers", fields: [userId], references: [id])
  orders Order[] @relation("voucherOrders")
}
```

- [ ] **Step 2: Add relations to User model**

Add after existing relations:
```prisma
  loyalty  Loyalty?   @relation("loyalty")
  vouchers Voucher[]  @relation("vouchers")
```

- [ ] **Step 3: Add voucherId to Order model**

Add to Order model (after `refundStatus`):
```prisma
  voucherId String?
  voucher   Voucher? @relation("voucherOrders", fields: [voucherId], references: [id])
```

- [ ] **Step 4: Add constants**

Append to `lib/constants.ts`:
```ts
export const VOUCHER_TYPE = {
  FIRST_ORDER: "FIRST_ORDER",
  FIFTH_ORDER: "FIFTH_ORDER",
  STREAK: "STREAK",
  REFERRAL: "REFERRAL",
  CUSTOM: "CUSTOM",
} as const;

export type VoucherType = (typeof VOUCHER_TYPE)[keyof typeof VOUCHER_TYPE];

export const LOYALTY_RULES = {
  ORDERS_FOR_DISCOUNT: 5,
  DISCOUNT_PERCENT: 10,
  STREAK_DAYS_FOR_FREE_MEAL: 5,
  FIRST_ORDER_DISCOUNT_PERCENT: 20,
  REFERRAL_DISCOUNT_PERCENT: 10,
} as const;
```

- [ ] **Step 5: Run prisma generate and validate**

```bash
npx prisma generate && npx prisma validate
```

- [ ] **Step 6: Commit**

```bash
git add prisma/schema.prisma lib/constants.ts
git commit -m "feat(phase4): add Loyalty and Voucher models with VoucherType enum"
```

---

## Task 2: Voucher Module

**Files:**
- Create: `modules/loyalty/vouchers.ts`
- Test: `tests/modules/loyalty/vouchers.test.ts`

- [ ] **Step 1: Write voucher tests**

Create `tests/modules/loyalty/vouchers.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import {
  generateVoucherCode,
  calculateDiscount,
  isVoucherValid,
  type VoucherLike,
} from "@/modules/loyalty/vouchers";

describe("voucher helpers", () => {
  it("generateVoucherCode produces 8-char uppercase code", () => {
    const code = generateVoucherCode();
    expect(code.length).toBe(8);
    expect(code).toMatch(/^[A-Z0-9]+$/);
  });

  it("generateVoucherCode produces unique codes", () => {
    const codes = new Set(Array.from({ length: 100 }, () => generateVoucherCode()));
    expect(codes.size).toBe(100);
  });

  it("calculateDiscount applies percentage correctly", () => {
    const voucher: VoucherLike = { discountPercent: 20, discountAmount: null, freeMeal: false };
    expect(calculateDiscount(voucher, 100)).toBe(20);
  });

  it("calculateDiscount applies fixed amount", () => {
    const voucher: VoucherLike = { discountPercent: null, discountAmount: 15, freeMeal: false };
    expect(calculateDiscount(voucher, 100)).toBe(15);
  });

  it("calculateDiscount caps at order total", () => {
    const voucher: VoucherLike = { discountPercent: null, discountAmount: 200, freeMeal: false };
    expect(calculateDiscount(voucher, 100)).toBe(100);
  });

  it("calculateDiscount returns full amount for free meal", () => {
    const voucher: VoucherLike = { discountPercent: null, discountAmount: null, freeMeal: true };
    expect(calculateDiscount(voucher, 85)).toBe(85);
  });

  it("isVoucherValid returns true for active unexpired voucher", () => {
    const voucher = {
      active: true, expiresAt: new Date(Date.now() + 86400000),
      maxUses: 10, usedCount: 5,
    };
    expect(isVoucherValid(voucher)).toBe(true);
  });

  it("isVoucherValid returns false for inactive voucher", () => {
    expect(isVoucherValid({ active: false, expiresAt: null, maxUses: null, usedCount: 0 })).toBe(false);
  });

  it("isVoucherValid returns false for expired voucher", () => {
    const voucher = {
      active: true, expiresAt: new Date(Date.now() - 86400000),
      maxUses: null, usedCount: 0,
    };
    expect(isVoucherValid(voucher)).toBe(false);
  });

  it("isVoucherValid returns false when max uses reached", () => {
    const voucher = { active: true, expiresAt: null, maxUses: 5, usedCount: 5 };
    expect(isVoucherValid(voucher)).toBe(false);
  });

  it("isVoucherValid allows null maxUses (unlimited)", () => {
    const voucher = { active: true, expiresAt: null, maxUses: null, usedCount: 999 };
    expect(isVoucherValid(voucher)).toBe(true);
  });
});
```

- [ ] **Step 2: Implement voucher module**

Create `modules/loyalty/vouchers.ts`:
```ts
export type VoucherLike = {
  discountPercent: number | null;
  discountAmount: number | null;
  freeMeal: boolean;
};

export function generateVoucherCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function calculateDiscount(voucher: VoucherLike, orderTotal: number): number {
  if (voucher.freeMeal) return orderTotal;
  if (voucher.discountPercent) {
    return Math.min(orderTotal, Math.round(orderTotal * voucher.discountPercent / 100));
  }
  if (voucher.discountAmount) {
    return Math.min(orderTotal, Number(voucher.discountAmount));
  }
  return 0;
}

export function isVoucherValid(voucher: {
  active: boolean;
  expiresAt: Date | null;
  maxUses: number | null;
  usedCount: number;
}): boolean {
  if (!voucher.active) return false;
  if (voucher.expiresAt && new Date(voucher.expiresAt) < new Date()) return false;
  if (voucher.maxUses !== null && voucher.usedCount >= voucher.maxUses) return false;
  return true;
}

export async function createVoucher(data: {
  type: string;
  discountPercent?: number;
  discountAmount?: number;
  freeMeal?: boolean;
  maxUses?: number;
  userId?: string;
  expiresAt?: Date;
}) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.voucher.create({
    data: {
      code: generateVoucherCode(),
      type: data.type as any,
      discountPercent: data.discountPercent ?? null,
      discountAmount: data.discountAmount ?? null,
      freeMeal: data.freeMeal ?? false,
      maxUses: data.maxUses ?? null,
      userId: data.userId ?? null,
      expiresAt: data.expiresAt ?? null,
      active: true,
    },
  });
}

export async function getVoucherByCode(code: string) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.voucher.findUnique({ where: { code } });
}

export async function redeemVoucher(voucherId: string) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.voucher.update({
    where: { id: voucherId },
    data: { usedCount: { increment: 1 } },
  });
}

export async function getUserVouchers(userId: string) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.voucher.findMany({
    where: {
      OR: [
        { userId },
        { userId: null }, // Global vouchers
      ],
      active: true,
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getAllVouchers() {
  const { prisma } = await import("@/lib/prisma");
  return prisma.voucher.findMany({
    include: { user: { select: { name: true, email: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function deactivateVoucher(id: string) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.voucher.update({ where: { id }, data: { active: false } });
}
```

- [ ] **Step 3: Run tests — all 11 should pass**

- [ ] **Step 4: Commit**

```bash
git add modules/loyalty/vouchers.ts tests/modules/loyalty/
git commit -m "feat(phase4): voucher module with generation, discount calculation, and validation"
```

---

## Task 3: Loyalty Engine

**Files:**
- Create: `modules/loyalty/engine.ts`
- Test: `tests/modules/loyalty/engine.test.ts`

- [ ] **Step 1: Write loyalty engine tests**

Create `tests/modules/loyalty/engine.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import {
  shouldAwardFifthOrderDiscount,
  shouldAwardStreakReward,
  isConsecutiveDay,
  getNextMilestone,
} from "@/modules/loyalty/engine";

describe("loyalty engine", () => {
  it("shouldAwardFifthOrderDiscount at 5th order", () => {
    expect(shouldAwardFifthOrderDiscount(5)).toBe(true);
  });

  it("shouldAwardFifthOrderDiscount at 10th order", () => {
    expect(shouldAwardFifthOrderDiscount(10)).toBe(true);
  });

  it("shouldAwardFifthOrderDiscount not at 3rd", () => {
    expect(shouldAwardFifthOrderDiscount(3)).toBe(false);
  });

  it("shouldAwardStreakReward at 5 consecutive days", () => {
    expect(shouldAwardStreakReward(5)).toBe(true);
  });

  it("shouldAwardStreakReward not at 3", () => {
    expect(shouldAwardStreakReward(3)).toBe(false);
  });

  it("isConsecutiveDay returns true for next day", () => {
    const yesterday = new Date("2026-03-26");
    const today = new Date("2026-03-27");
    expect(isConsecutiveDay(yesterday, today)).toBe(true);
  });

  it("isConsecutiveDay returns false for same day", () => {
    const today = new Date("2026-03-27");
    expect(isConsecutiveDay(today, today)).toBe(false);
  });

  it("isConsecutiveDay returns false for gap", () => {
    const twoDaysAgo = new Date("2026-03-25");
    const today = new Date("2026-03-27");
    expect(isConsecutiveDay(twoDaysAgo, today)).toBe(false);
  });

  it("getNextMilestone shows orders until next discount", () => {
    const result = getNextMilestone(3);
    expect(result.ordersUntilDiscount).toBe(2);
    expect(result.nextMilestone).toBe(5);
  });

  it("getNextMilestone at exact milestone", () => {
    const result = getNextMilestone(5);
    expect(result.ordersUntilDiscount).toBe(5);
    expect(result.nextMilestone).toBe(10);
  });
});
```

- [ ] **Step 2: Implement loyalty engine**

Create `modules/loyalty/engine.ts`:
```ts
import { LOYALTY_RULES } from "@/lib/constants";

export function shouldAwardFifthOrderDiscount(totalOrders: number): boolean {
  return totalOrders > 0 && totalOrders % LOYALTY_RULES.ORDERS_FOR_DISCOUNT === 0;
}

export function shouldAwardStreakReward(consecutiveDays: number): boolean {
  return consecutiveDays >= LOYALTY_RULES.STREAK_DAYS_FOR_FREE_MEAL;
}

export function isConsecutiveDay(lastDate: Date, currentDate: Date): boolean {
  const last = new Date(lastDate);
  last.setHours(0, 0, 0, 0);
  const current = new Date(currentDate);
  current.setHours(0, 0, 0, 0);
  const diffMs = current.getTime() - last.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays === 1;
}

export function getNextMilestone(totalOrders: number) {
  const nextMilestone = Math.ceil((totalOrders + 1) / LOYALTY_RULES.ORDERS_FOR_DISCOUNT) * LOYALTY_RULES.ORDERS_FOR_DISCOUNT;
  const ordersUntilDiscount = nextMilestone - totalOrders;
  return { nextMilestone, ordersUntilDiscount };
}

export async function getOrCreateLoyalty(userId: string) {
  const { prisma } = await import("@/lib/prisma");
  const existing = await prisma.loyalty.findUnique({ where: { userId } });
  if (existing) return existing;
  return prisma.loyalty.create({ data: { userId } });
}

export async function processOrderCompleted(userId: string) {
  const { prisma } = await import("@/lib/prisma");
  const { createVoucher } = await import("./vouchers");

  const loyalty = await getOrCreateLoyalty(userId);
  const now = new Date();
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);

  // Calculate consecutive days
  let newConsecutiveDays = loyalty.consecutiveDays;
  if (loyalty.lastOrderDate) {
    if (isConsecutiveDay(loyalty.lastOrderDate, now)) {
      newConsecutiveDays += 1;
    } else {
      const lastDate = new Date(loyalty.lastOrderDate);
      lastDate.setHours(0, 0, 0, 0);
      if (lastDate.getTime() !== today.getTime()) {
        // Not same day and not consecutive — reset
        newConsecutiveDays = 1;
      }
      // Same day — don't change
    }
  } else {
    newConsecutiveDays = 1;
  }

  const newTotalOrders = loyalty.totalOrders + 1;
  const newWeeklyOrders = loyalty.weeklyOrders + 1;

  // Update loyalty record
  const updated = await prisma.loyalty.update({
    where: { userId },
    data: {
      totalOrders: newTotalOrders,
      weeklyOrders: newWeeklyOrders,
      consecutiveDays: newConsecutiveDays,
      lastOrderDate: now,
    },
  });

  const rewards: string[] = [];

  // Check 5th order milestone
  if (shouldAwardFifthOrderDiscount(newTotalOrders)) {
    await createVoucher({
      type: "FIFTH_ORDER",
      discountPercent: LOYALTY_RULES.DISCOUNT_PERCENT,
      userId,
      maxUses: 1,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    });
    rewards.push(`${LOYALTY_RULES.DISCOUNT_PERCENT}% discount for your ${newTotalOrders}th order!`);
  }

  // Check streak reward
  if (shouldAwardStreakReward(newConsecutiveDays)) {
    await createVoucher({
      type: "STREAK",
      freeMeal: true,
      userId,
      maxUses: 1,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    });
    rewards.push("Free meal voucher for your 5-day streak!");
    // Reset streak after awarding
    await prisma.loyalty.update({
      where: { userId },
      data: { consecutiveDays: 0 },
    });
  }

  return { loyalty: updated, rewards };
}

export async function processFirstOrderVoucher(userId: string) {
  const { createVoucher } = await import("./vouchers");
  return createVoucher({
    type: "FIRST_ORDER",
    discountPercent: LOYALTY_RULES.FIRST_ORDER_DISCOUNT_PERCENT,
    userId,
    maxUses: 1,
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  });
}

export async function processReferralReward(referrerUserId: string, referredUserId: string) {
  const { createVoucher } = await import("./vouchers");

  // Both parties get a discount voucher
  await Promise.all([
    createVoucher({
      type: "REFERRAL",
      discountPercent: LOYALTY_RULES.REFERRAL_DISCOUNT_PERCENT,
      userId: referrerUserId,
      maxUses: 1,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    }),
    createVoucher({
      type: "REFERRAL",
      discountPercent: LOYALTY_RULES.REFERRAL_DISCOUNT_PERCENT,
      userId: referredUserId,
      maxUses: 1,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    }),
  ]);
}

export async function resetWeeklyLoyalty() {
  const { prisma } = await import("@/lib/prisma");
  await prisma.loyalty.updateMany({
    data: {
      weeklyOrders: 0,
      consecutiveDays: 0,
      weekResetDate: new Date(),
    },
  });
}
```

- [ ] **Step 3: Create loyalty progress helper**

Create `modules/loyalty/progress.ts`:
```ts
import { getNextMilestone } from "./engine";

export async function getLoyaltyProgress(userId: string) {
  const { prisma } = await import("@/lib/prisma");

  const loyalty = await prisma.loyalty.findUnique({ where: { userId } });

  if (!loyalty) {
    return {
      totalOrders: 0,
      weeklyOrders: 0,
      consecutiveDays: 0,
      freeMealsClaimed: 0,
      nextMilestone: 5,
      ordersUntilDiscount: 5,
      streakProgress: 0,
      streakTarget: 5,
    };
  }

  const milestone = getNextMilestone(loyalty.totalOrders);

  return {
    totalOrders: loyalty.totalOrders,
    weeklyOrders: loyalty.weeklyOrders,
    consecutiveDays: loyalty.consecutiveDays,
    freeMealsClaimed: loyalty.freeMealsClaimed,
    nextMilestone: milestone.nextMilestone,
    ordersUntilDiscount: milestone.ordersUntilDiscount,
    streakProgress: loyalty.consecutiveDays,
    streakTarget: 5,
  };
}
```

- [ ] **Step 4: Run tests — all 10 should pass**

- [ ] **Step 5: Commit**

```bash
git add modules/loyalty/engine.ts modules/loyalty/progress.ts tests/modules/loyalty/engine.test.ts
git commit -m "feat(phase4): loyalty engine with streak tracking, milestones, and weekly reset"
```

---

## Task 4: Inngest Loyalty Events + Cron

**Files:**
- Create: `inngest/functions/loyalty-events.ts`
- Create: `inngest/functions/loyalty-cron.ts`
- Modify: `app/api/inngest/route.ts`
- Create: `emails/promo-notification.tsx`
- Create: `emails/loyalty-milestone.tsx`
- Modify: `modules/email/templates.ts`

- [ ] **Step 1: Create promo and loyalty email templates**

Create `emails/promo-notification.tsx`:
```tsx
import { Heading, Text, Section, Button } from "@react-email/components";
import { BaseLayout } from "./base-layout";

type Props = { customerName: string; voucherCode: string; description: string; menuUrl: string };

export function PromoNotification({ customerName, voucherCode, description, menuUrl }: Props) {
  return (
    <BaseLayout preview={`You've got a voucher: ${description}`}>
      <Heading style={{ fontSize: "24px", color: "#073B4C", margin: "0 0 16px" }}>You&apos;ve earned a reward! 🎉</Heading>
      <Text style={{ fontSize: "16px", color: "#073B4C", lineHeight: "1.6" }}>
        Hi {customerName}, {description}
      </Text>
      <Section style={{ textAlign: "center", margin: "24px 0", padding: "20px", backgroundColor: "#FFF3EB", borderRadius: "12px" }}>
        <Text style={{ fontSize: "14px", color: "#8B9DAF", margin: "0 0 8px" }}>Your voucher code:</Text>
        <Text style={{ fontSize: "28px", fontWeight: "800", color: "#FF6B35", margin: "0", letterSpacing: "4px" }}>{voucherCode}</Text>
      </Section>
      <Section style={{ textAlign: "center", margin: "24px 0" }}>
        <Button href={menuUrl} style={{ backgroundColor: "#FF6B35", color: "#FFFFFF", padding: "14px 28px", borderRadius: "12px", fontSize: "16px", fontWeight: "600", textDecoration: "none" }}>
          Order Now
        </Button>
      </Section>
    </BaseLayout>
  );
}
export default PromoNotification;
```

Create `emails/loyalty-milestone.tsx`:
```tsx
import { Heading, Text, Section, Button } from "@react-email/components";
import { BaseLayout } from "./base-layout";

type Props = { customerName: string; milestone: string; reward: string; menuUrl: string };

export function LoyaltyMilestone({ customerName, milestone, reward, menuUrl }: Props) {
  return (
    <BaseLayout preview={`Milestone reached: ${milestone}`}>
      <Heading style={{ fontSize: "24px", color: "#073B4C", margin: "0 0 16px" }}>Milestone Reached! 🏆</Heading>
      <Text style={{ fontSize: "16px", color: "#073B4C", lineHeight: "1.6" }}>
        Congratulations {customerName}! You&apos;ve hit a milestone: <strong>{milestone}</strong>
      </Text>
      <Text style={{ fontSize: "16px", color: "#073B4C", lineHeight: "1.6" }}>
        Your reward: <strong>{reward}</strong>
      </Text>
      <Section style={{ textAlign: "center", margin: "24px 0" }}>
        <Button href={menuUrl} style={{ backgroundColor: "#06D6A0", color: "#FFFFFF", padding: "14px 28px", borderRadius: "12px", fontSize: "16px", fontWeight: "600", textDecoration: "none" }}>
          Use Your Reward
        </Button>
      </Section>
    </BaseLayout>
  );
}
export default LoyaltyMilestone;
```

- [ ] **Step 2: Add to template registry**

Add to TEMPLATES in `modules/email/templates.ts`:
```ts
  "promo-notification": {
    subject: "You've earned a reward! 🎉",
    category: "promo",
    component: "emails/promo-notification",
  },
  "loyalty-milestone": {
    subject: "Milestone Reached! 🏆",
    category: "promo",
    component: "emails/loyalty-milestone",
  },
```

- [ ] **Step 3: Create loyalty Inngest event functions**

Create `inngest/functions/loyalty-events.ts`:
```ts
import { inngest } from "../client";

export const onOrderCompletedLoyalty = inngest.createFunction(
  { id: "on-order-completed-loyalty", name: "Process Loyalty on Order Completed" },
  { event: "order/completed" },
  async ({ event, step }) => {
    const { userId, userEmail, userName } = event.data;
    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

    const result = await step.run("process-loyalty", async () => {
      const { processOrderCompleted } = await import("@/modules/loyalty/engine");
      return processOrderCompleted(userId);
    });

    // Send reward emails if any
    if (result.rewards.length > 0) {
      for (const reward of result.rewards) {
        await step.sendEvent(`send-loyalty-email-${reward.slice(0, 20)}`, {
          name: "email/send",
          data: {
            to: userEmail,
            toUserId: userId,
            templateName: "loyalty-milestone",
            templateProps: {
              customerName: userName,
              milestone: `${result.loyalty.totalOrders} orders!`,
              reward,
              menuUrl: `${baseUrl}/menu`,
            },
          },
        });
      }
    }

    // Check and complete referral on first order
    if (result.loyalty.totalOrders === 1) {
      await step.run("complete-referral", async () => {
        const { completeReferral } = await import("@/modules/referral/referrals");
        const { processReferralReward } = await import("@/modules/loyalty/engine");

        const referral = await completeReferral(userId);
        if (referral) {
          await processReferralReward(referral.referrerUserId, referral.referredUserId);
        }
      });
    }
  },
);

export const onUserRegisteredLoyalty = inngest.createFunction(
  { id: "on-user-registered-loyalty", name: "Create First Order Voucher on Registration" },
  { event: "user/registered" },
  async ({ event, step }) => {
    const { userId, userEmail, userName } = event.data;
    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

    const voucher = await step.run("create-first-order-voucher", async () => {
      const { processFirstOrderVoucher } = await import("@/modules/loyalty/engine");
      return processFirstOrderVoucher(userId);
    });

    await step.sendEvent("send-welcome-voucher-email", {
      name: "email/send",
      data: {
        to: userEmail,
        toUserId: userId,
        templateName: "promo-notification",
        templateProps: {
          customerName: userName,
          voucherCode: voucher.code,
          description: "here's your 20% discount on your first order!",
          menuUrl: `${baseUrl}/menu`,
        },
      },
    });
  },
);
```

- [ ] **Step 4: Create weekly reset cron**

Create `inngest/functions/loyalty-cron.ts`:
```ts
import { inngest } from "../client";

export const weeklyLoyaltyReset = inngest.createFunction(
  { id: "weekly-loyalty-reset", name: "Weekly Loyalty Reset" },
  { cron: "0 0 * * 1" }, // Every Monday at midnight
  async ({ step }) => {
    await step.run("reset-weekly-loyalty", async () => {
      const { resetWeeklyLoyalty } = await import("@/modules/loyalty/engine");
      await resetWeeklyLoyalty();
    });

    return { reset: true, timestamp: new Date().toISOString() };
  },
);
```

- [ ] **Step 5: Register new functions in Inngest serve route**

Read `app/api/inngest/route.ts` and add imports + register:
```ts
import { onOrderCompletedLoyalty, onUserRegisteredLoyalty } from "@/inngest/functions/loyalty-events";
import { weeklyLoyaltyReset } from "@/inngest/functions/loyalty-cron";
```
Add all three to the functions array.

- [ ] **Step 6: Wire user/registered event in registration API**

Read `app/api/auth/register/route.ts`. After the user is created, add Inngest event emission:
```ts
const { inngest } = await import("@/inngest/client");
await inngest.send({
  name: "user/registered",
  data: { userId: user.id, userEmail: user.email, userName: user.name },
});
```

- [ ] **Step 7: Commit**

```bash
git add inngest/functions/loyalty-events.ts inngest/functions/loyalty-cron.ts emails/promo-notification.tsx emails/loyalty-milestone.tsx modules/email/templates.ts app/api/inngest/route.ts app/api/auth/register/route.ts
git commit -m "feat(phase4): Inngest loyalty events, weekly cron reset, promo/milestone emails"
```

---

## Task 5: Voucher API Routes + Checkout Integration

**Files:**
- Create: `app/api/vouchers/route.ts`
- Create: `app/api/vouchers/[code]/route.ts`
- Create: `app/api/loyalty/route.ts`
- Create: `app/api/admin/promos/route.ts`
- Modify: `modules/ordering/orders.ts` — integrate voucher redemption into createOrder

- [ ] **Step 1: Create voucher API routes**

Create `app/api/vouchers/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { getUserVouchers } from "@/modules/loyalty/vouchers";

export async function GET() {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const vouchers = await getUserVouchers(session.user.id);
  return NextResponse.json(vouchers);
}
```

Create `app/api/vouchers/[code]/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { getVoucherByCode, isVoucherValid, calculateDiscount } from "@/modules/loyalty/vouchers";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> },
) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { code } = await params;
  const voucher = await getVoucherByCode(code);

  if (!voucher) return NextResponse.json({ error: "Voucher not found" }, { status: 404 });
  if (!isVoucherValid(voucher)) return NextResponse.json({ error: "Voucher is expired or fully used" }, { status: 400 });

  // Check personal voucher ownership
  if (voucher.userId && voucher.userId !== session.user.id) {
    return NextResponse.json({ error: "This voucher belongs to another user" }, { status: 403 });
  }

  return NextResponse.json({
    id: voucher.id,
    code: voucher.code,
    type: voucher.type,
    discountPercent: voucher.discountPercent,
    discountAmount: voucher.discountAmount ? Number(voucher.discountAmount) : null,
    freeMeal: voucher.freeMeal,
  });
}
```

Create `app/api/loyalty/route.ts`:
```ts
import { NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { getLoyaltyProgress } from "@/modules/loyalty/progress";

export async function GET() {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const progress = await getLoyaltyProgress(session.user.id);
  return NextResponse.json(progress);
}
```

Create `app/api/admin/promos/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { getAllVouchers, createVoucher, deactivateVoucher } from "@/modules/loyalty/vouchers";

export async function GET() {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return NextResponse.json(await getAllVouchers());
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const data = await request.json();
  const voucher = await createVoucher({
    type: data.type ?? "CUSTOM",
    discountPercent: data.discountPercent,
    discountAmount: data.discountAmount,
    freeMeal: data.freeMeal,
    maxUses: data.maxUses,
    userId: data.userId,
    expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
  });
  return NextResponse.json(voucher, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await request.json();
  await deactivateVoucher(id);
  return NextResponse.json({ deactivated: true });
}
```

- [ ] **Step 2: Integrate voucher into checkout (modify createOrder)**

Read `modules/ordering/orders.ts`. In the `createOrder` function, add voucher support:

Add `voucherCode?: string` to the function's data parameter type.

After calculating `totalPrice` and before creating the order, add voucher logic:

```ts
let discountApplied = 0;
let voucherId: string | null = null;

if (data.voucherCode) {
  const { getVoucherByCode, isVoucherValid, calculateDiscount, redeemVoucher } = await import("@/modules/loyalty/vouchers");
  const voucher = await getVoucherByCode(data.voucherCode);
  if (voucher && isVoucherValid(voucher)) {
    if (!voucher.userId || voucher.userId === data.userId) {
      discountApplied = calculateDiscount(
        { discountPercent: voucher.discountPercent, discountAmount: voucher.discountAmount ? Number(voucher.discountAmount) : null, freeMeal: voucher.freeMeal },
        totalPrice,
      );
      voucherId = voucher.id;
      await redeemVoucher(voucher.id);
    }
  }
}
```

Then update the `prisma.order.create` data to include:
```ts
discountApplied: discountApplied > 0 ? discountApplied : null,
totalPrice: totalPrice - discountApplied,
voucherId,
```

- [ ] **Step 3: Commit**

```bash
git add app/api/vouchers/ app/api/loyalty/ app/api/admin/promos/ modules/ordering/orders.ts
git commit -m "feat(phase4): voucher API routes, loyalty API, admin promo management, checkout voucher integration"
```

---

## Task 6: Loyalty & Promo UI Components

**Files:**
- Create: `components/loyalty/loyalty-progress.tsx`
- Create: `components/loyalty/loyalty-stats.tsx`
- Create: `components/loyalty/voucher-card.tsx`
- Create: `components/loyalty/voucher-list.tsx`
- Create: `components/admin/voucher-form.tsx`
- Create: `components/admin/promo-table.tsx`

- [ ] **Step 1: Create loyalty progress component**

Create `components/loyalty/loyalty-progress.tsx`:
```tsx
"use client";

import { Card } from "@/components/ui/card";
import { motion } from "framer-motion";

type LoyaltyProgressProps = {
  progress: {
    totalOrders: number;
    ordersUntilDiscount: number;
    nextMilestone: number;
    consecutiveDays: number;
    streakTarget: number;
  };
};

export function LoyaltyProgress({ progress }: LoyaltyProgressProps) {
  const discountPercent = ((progress.nextMilestone - progress.ordersUntilDiscount) / progress.nextMilestone) * 100;
  const streakPercent = (progress.consecutiveDays / progress.streakTarget) * 100;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Card className="p-6">
        <h3 className="font-heading font-bold text-lg mb-2">Order Milestone</h3>
        <p className="text-sm text-muted mb-3">
          {progress.ordersUntilDiscount} order{progress.ordersUntilDiscount !== 1 ? "s" : ""} until your next 10% discount
        </p>
        <div className="w-full bg-border rounded-full h-4 overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-primary to-secondary rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${discountPercent}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </div>
        <p className="text-xs text-muted mt-2">
          {progress.totalOrders} total orders • Next milestone: {progress.nextMilestone}
        </p>
      </Card>

      <Card className="p-6">
        <h3 className="font-heading font-bold text-lg mb-2">Daily Streak 🔥</h3>
        <p className="text-sm text-muted mb-3">
          {progress.consecutiveDays}/{progress.streakTarget} consecutive days — {progress.streakTarget - progress.consecutiveDays} more for a free meal!
        </p>
        <div className="flex gap-1">
          {Array.from({ length: progress.streakTarget }, (_, i) => (
            <motion.div
              key={i}
              className={`flex-1 h-8 rounded-lg ${i < progress.consecutiveDays ? "bg-accent" : "bg-border"}`}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: i * 0.1 }}
            />
          ))}
        </div>
      </Card>
    </div>
  );
}
```

- [ ] **Step 2: Create voucher card and list**

Create `components/loyalty/voucher-card.tsx`:
```tsx
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";

type VoucherCardProps = {
  voucher: {
    id: string; code: string; type: string; discountPercent: number | null;
    discountAmount: number | null; freeMeal: boolean; expiresAt: string | null; active: boolean;
  };
};

const TYPE_LABELS: Record<string, string> = {
  FIRST_ORDER: "First Order", FIFTH_ORDER: "Milestone", STREAK: "Streak Reward",
  REFERRAL: "Referral", CUSTOM: "Special",
};

export function VoucherCard({ voucher }: VoucherCardProps) {
  const discount = voucher.freeMeal
    ? "FREE MEAL"
    : voucher.discountPercent
      ? `${voucher.discountPercent}% OFF`
      : voucher.discountAmount
        ? `${formatCurrency(voucher.discountAmount)} OFF`
        : "Discount";

  return (
    <Card className="p-4 border-l-4 border-l-primary">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-heading font-bold text-xl text-primary">{discount}</p>
          <Badge variant="info" className="mt-1">{TYPE_LABELS[voucher.type] ?? voucher.type}</Badge>
        </div>
        <code className="font-mono font-bold text-sm bg-surface-hover px-3 py-1 rounded-lg">{voucher.code}</code>
      </div>
      {voucher.expiresAt && (
        <p className="text-xs text-muted mt-2">
          Expires: {new Date(voucher.expiresAt).toLocaleDateString("en-PH")}
        </p>
      )}
    </Card>
  );
}
```

Create `components/loyalty/voucher-list.tsx`:
```tsx
"use client";

import { useState, useEffect } from "react";
import { VoucherCard } from "./voucher-card";

export function VoucherList() {
  const [vouchers, setVouchers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/vouchers")
      .then((r) => r.json())
      .then(setVouchers)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-muted text-sm">Loading vouchers...</p>;

  const active = vouchers.filter((v) => v.active);
  if (active.length === 0) return <p className="text-muted text-sm">No vouchers available yet. Keep ordering!</p>;

  return (
    <div className="space-y-3">
      {active.map((v) => (
        <VoucherCard key={v.id} voucher={{ ...v, discountAmount: v.discountAmount ? Number(v.discountAmount) : null }} />
      ))}
    </div>
  );
}
```

- [ ] **Step 3: Create loyalty stats**

Create `components/loyalty/loyalty-stats.tsx`:
```tsx
import { Card } from "@/components/ui/card";

type Props = {
  stats: { totalOrders: number; weeklyOrders: number; consecutiveDays: number; freeMealsClaimed: number };
};

export function LoyaltyStats({ stats }: Props) {
  const items = [
    { label: "Total Orders", value: stats.totalOrders, icon: "📦" },
    { label: "This Week", value: stats.weeklyOrders, icon: "📅" },
    { label: "Day Streak", value: stats.consecutiveDays, icon: "🔥" },
    { label: "Free Meals", value: stats.freeMealsClaimed, icon: "🎉" },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {items.map((item) => (
        <Card key={item.label} className="p-4 text-center">
          <div className="text-2xl mb-1">{item.icon}</div>
          <p className="text-xs text-muted">{item.label}</p>
          <p className="font-heading font-bold text-2xl">{item.value}</p>
        </Card>
      ))}
    </div>
  );
}
```

- [ ] **Step 4: Create admin voucher form and promo table**

Create `components/admin/voucher-form.tsx`:
```tsx
"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import toast from "react-hot-toast";

type Props = { onCreated: () => void };

export function VoucherForm({ onCreated }: Props) {
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    const form = new FormData(e.currentTarget);
    const data: any = {
      type: "CUSTOM",
      discountPercent: form.get("discountPercent") ? Number(form.get("discountPercent")) : undefined,
      discountAmount: form.get("discountAmount") ? Number(form.get("discountAmount")) : undefined,
      freeMeal: form.get("freeMeal") === "on",
      maxUses: form.get("maxUses") ? Number(form.get("maxUses")) : undefined,
      expiresAt: form.get("expiresAt") || undefined,
    };

    try {
      const res = await fetch("/api/admin/promos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error();
      toast.success("Voucher created!");
      onCreated();
      (e.target as HTMLFormElement).reset();
    } catch {
      toast.error("Failed to create voucher");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="p-4">
      <h3 className="font-heading font-bold mb-3">Create Custom Voucher</h3>
      <form onSubmit={handleSubmit} className="space-y-3">
        <Input label="Discount % (e.g., 20)" name="discountPercent" type="number" min="1" max="100" />
        <Input label="Or Fixed Amount ₱ (e.g., 50)" name="discountAmount" type="number" step="0.01" />
        <div className="flex items-center gap-2">
          <input type="checkbox" name="freeMeal" id="freeMeal" />
          <label htmlFor="freeMeal" className="text-sm">Free Meal Voucher</label>
        </div>
        <Input label="Max Uses (empty = unlimited)" name="maxUses" type="number" />
        <Input label="Expires At" name="expiresAt" type="date" />
        <Button type="submit" loading={loading} className="w-full">Create Voucher</Button>
      </form>
    </Card>
  );
}
```

Create `components/admin/promo-table.tsx`:
```tsx
"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";
import toast from "react-hot-toast";

type Voucher = {
  id: string; code: string; type: string; discountPercent: number | null;
  discountAmount: string | null; freeMeal: boolean; maxUses: number | null;
  usedCount: number; active: boolean; expiresAt: string | null; createdAt: string;
  user?: { name: string; email: string } | null;
};

type Props = { vouchers: Voucher[]; onRefresh: () => void };

export function PromoTable({ vouchers, onRefresh }: Props) {
  async function handleDeactivate(id: string) {
    try {
      await fetch("/api/admin/promos", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      toast.success("Voucher deactivated");
      onRefresh();
    } catch {
      toast.error("Failed to deactivate");
    }
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-muted">
            <th className="pb-3 font-medium">Code</th>
            <th className="pb-3 font-medium">Type</th>
            <th className="pb-3 font-medium">Discount</th>
            <th className="pb-3 font-medium">User</th>
            <th className="pb-3 font-medium">Uses</th>
            <th className="pb-3 font-medium">Status</th>
            <th className="pb-3 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {vouchers.map((v) => (
            <tr key={v.id} className="border-b border-border">
              <td className="py-3 font-mono font-bold">{v.code}</td>
              <td className="py-3"><Badge variant="info">{v.type}</Badge></td>
              <td className="py-3">
                {v.freeMeal ? "FREE MEAL" : v.discountPercent ? `${v.discountPercent}%` : v.discountAmount ? formatCurrency(Number(v.discountAmount)) : "—"}
              </td>
              <td className="py-3 text-sm">{v.user?.name ?? "Global"}</td>
              <td className="py-3">{v.usedCount}/{v.maxUses ?? "∞"}</td>
              <td className="py-3">
                <Badge variant={v.active ? "success" : "danger"}>{v.active ? "Active" : "Inactive"}</Badge>
              </td>
              <td className="py-3">
                {v.active && <Button size="sm" variant="danger" onClick={() => handleDeactivate(v.id)}>Deactivate</Button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add components/loyalty/ components/admin/voucher-form.tsx components/admin/promo-table.tsx
git commit -m "feat(phase4): loyalty progress, voucher cards, admin voucher form and promo table"
```

---

## Task 7: Loyalty & Promo Pages

**Files:**
- Create: `app/(customer)/loyalty/page.tsx`
- Create: `app/(admin)/promos/page.tsx`
- Modify: `components/layouts/customer-nav.tsx` — add Loyalty link
- Modify: `components/layouts/admin-sidebar.tsx` — add Promos link
- Modify: `app/(customer)/checkout/page.tsx` — add voucher code input

- [ ] **Step 1: Create customer loyalty page**

Create `app/(customer)/loyalty/page.tsx`:
```tsx
"use client";

import { useState, useEffect } from "react";
import { LoyaltyProgress } from "@/components/loyalty/loyalty-progress";
import { LoyaltyStats } from "@/components/loyalty/loyalty-stats";
import { VoucherList } from "@/components/loyalty/voucher-list";
import { ReferralCard } from "@/components/social/referral-card";

export default function LoyaltyPage() {
  const [progress, setProgress] = useState<any>(null);
  const [referralCode, setReferralCode] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/loyalty").then((r) => r.json()),
      fetch("/api/user/profile").then((r) => r.json()),
    ]).then(([prog, profile]) => {
      setProgress(prog);
      setReferralCode(profile.referralCode ?? "");
      setLoading(false);
    });
  }, []);

  if (loading) return <p className="text-center text-muted py-12">Loading...</p>;

  return (
    <div className="space-y-8">
      <h1 className="font-heading font-bold text-3xl">Loyalty & Rewards</h1>

      {progress && (
        <>
          <LoyaltyStats stats={progress} />
          <LoyaltyProgress progress={progress} />
        </>
      )}

      <section>
        <h2 className="font-heading font-bold text-xl mb-4">Your Vouchers</h2>
        <VoucherList />
      </section>

      <section>
        <h2 className="font-heading font-bold text-xl mb-4">Refer a Friend</h2>
        <ReferralCard referralCode={referralCode} />
      </section>
    </div>
  );
}
```

- [ ] **Step 2: Create admin promos page**

Create `app/(admin)/promos/page.tsx`:
```tsx
"use client";

import { useState, useEffect } from "react";
import { VoucherForm } from "@/components/admin/voucher-form";
import { PromoTable } from "@/components/admin/promo-table";

export default function PromosPage() {
  const [vouchers, setVouchers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchVouchers() {
    const res = await fetch("/api/admin/promos");
    setVouchers(await res.json());
    setLoading(false);
  }

  useEffect(() => { fetchVouchers(); }, []);

  return (
    <div>
      <h1 className="font-heading font-bold text-3xl mb-6">Promos & Vouchers</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <VoucherForm onCreated={fetchVouchers} />
        <div className="lg:col-span-2">
          {loading ? <p className="text-muted">Loading...</p> : <PromoTable vouchers={vouchers} onRefresh={fetchVouchers} />}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Update navs**

Add to `components/layouts/customer-nav.tsx` (after Favorites link for logged-in users):
```tsx
<Link href="/loyalty" className={cn("text-sm font-medium transition-colors",
  pathname === "/loyalty" ? "text-primary" : "text-muted hover:text-foreground")}>
  Rewards
</Link>
```

Add to `components/layouts/admin-sidebar.tsx` NAV_ITEMS:
```tsx
{ href: "/admin/promos", label: "Promos", icon: "🎟" },
```

- [ ] **Step 4: Add voucher input to checkout page**

Read `app/(customer)/checkout/page.tsx`. Add a voucher code input section between the payment method selection and the Place Order button. The voucher flow:
1. Text input for voucher code
2. "Apply" button that calls `GET /api/vouchers/{code}`
3. On success, show discount preview
4. Pass `voucherCode` in the order creation POST body

Add state:
```tsx
const [voucherCode, setVoucherCode] = useState("");
const [appliedVoucher, setAppliedVoucher] = useState<any>(null);
const [applyingVoucher, setApplyingVoucher] = useState(false);
```

Add voucher apply function:
```tsx
async function handleApplyVoucher() {
  if (!voucherCode.trim()) return;
  setApplyingVoucher(true);
  try {
    const res = await fetch(`/api/vouchers/${voucherCode}`);
    if (!res.ok) { const err = await res.json(); throw new Error(err.error); }
    const voucher = await res.json();
    setAppliedVoucher(voucher);
    toast.success("Voucher applied!");
  } catch (error: any) {
    toast.error(error.message ?? "Invalid voucher");
    setAppliedVoucher(null);
  } finally {
    setApplyingVoucher(false);
  }
}
```

Add `voucherCode: appliedVoucher ? voucherCode : undefined` to the order creation POST body.

Add a voucher UI section (Card with input + apply button + discount preview).

- [ ] **Step 5: Commit**

```bash
git add app/(customer)/loyalty/ app/(admin)/promos/ components/layouts/ app/(customer)/checkout/
git commit -m "feat(phase4): loyalty page, promo management, voucher checkout integration, nav updates"
```

---

## Task 8: Run All Tests & Final Verification

- [ ] **Step 1: Run all tests**

```bash
npx vitest run
```

Expected: ~92 tests pass (Phase 1: 39 + Phase 2: 15 + Phase 3: 17 + Phase 4: vouchers 11, engine 10 = ~92).

- [ ] **Step 2: Validate Prisma**

```bash
npx prisma validate && npx prisma generate
```

- [ ] **Step 3: Commit any fixes**

```bash
git add -A
git commit -m "feat(phase4): Phase 4 complete — loyalty engine, vouchers, promos"
```

---

## Summary

**8 tasks** covering the complete Phase 4 Loyalty & Promos system:

| # | Task | What it builds |
|---|------|---------------|
| 1 | Database Schema | 2 new models (Loyalty, Voucher) + VoucherType enum + Order.voucherId |
| 2 | Voucher Module | Code generation, discount calculation, validation, CRUD (11 tests) |
| 3 | Loyalty Engine | Streak tracking, 5th order milestone, weekly reset, referral rewards (10 tests) |
| 4 | Inngest Events + Cron | Loyalty processing on order.completed, first-order voucher on registration, weekly Monday reset |
| 5 | API Routes + Checkout | Voucher validation/apply, loyalty progress, admin promo CRUD, checkout voucher integration |
| 6 | UI Components | Loyalty progress bars, voucher cards, admin voucher form, promo table |
| 7 | Pages | Customer loyalty page, admin promos page, nav updates, checkout voucher input |
| 8 | Final Verification | Tests, prisma validate |
