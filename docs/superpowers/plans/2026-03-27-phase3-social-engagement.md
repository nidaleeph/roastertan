# Phase 3: Social & Engagement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add star reviews with photo uploads, pre-moderated public comments, favorites, repeat order shortcut, dish voting, social sharing, and a referral system with voucher rewards.

**Architecture:** Builds on Phase 1-2 modular monolith. New modules: `modules/social/` (reviews, comments, favorites, voting), `modules/referral/` (referral codes, voucher generation). Extends existing `modules/ordering/` with repeat order logic. Adds review-request email template to Phase 2's email system. Inngest handles review-request emails after order completion.

**Tech Stack:** Prisma (5 new models), R2 (review photos), Inngest (review-request event), Pusher (live comment moderation), React Email (review-request template)

**Depends on:** Phase 1 (auth, ordering, menu, R2 storage, UI primitives) + Phase 2 (email system, Inngest, notifications)

**Note on Voucher model:** The Voucher model from the spec is a Phase 4 concern (Loyalty & Promos). For Phase 3's referral system, we create referral tracking records. Voucher generation will be wired in Phase 4 when the voucher system exists.

---

## File Structure (Phase 3)

```
prisma/
  schema.prisma                           → Add 5 new models + CommentStatus enum

modules/
  social/
    reviews.ts                            → Review CRUD, average rating calculation
    comments.ts                           → Comment CRUD, moderation (approve/reject)
    favorites.ts                          → Favorite toggle, list
    voting.ts                             → Dish vote toggle, vote counts
  referral/
    referrals.ts                          → Referral tracking, code validation
  ordering/
    repeat.ts                             → Repeat order logic (clone previous order items)

emails/
  review-request.tsx                      → "How was your meal?" email template

inngest/
  functions/
    review-events.ts                      → Send review-request email after order completed

app/
  api/
    reviews/
      route.ts                            → Create review (POST), get reviews for dish (GET)
    comments/
      route.ts                            → Create comment (POST), get approved comments (GET)
    comments/moderate/route.ts            → Approve/reject comment (admin)
    favorites/
      route.ts                            → Toggle favorite (POST), get favorites (GET)
    votes/
      route.ts                            → Toggle vote (POST), get votes (GET)
    referrals/
      route.ts                            → Validate referral code (GET), track referral (POST)
    orders/repeat/route.ts                → Repeat a previous order (POST)
  (customer)/
    favorites/page.tsx                    → Customer favorites page
  (admin)/
    moderation/page.tsx                   → Comment moderation queue
  (public)/
    menu/[id]/page.tsx                    → Dish detail page (reviews, comments, voting)

components/
  social/
    star-rating.tsx                       → Interactive star rating input
    review-card.tsx                       → Single review display
    review-form.tsx                       → Review form (stars + text + photo upload)
    review-list.tsx                       → List of reviews for a dish
    comment-card.tsx                      → Single comment display
    comment-form.tsx                      → Comment input form
    comment-list.tsx                      → List of approved comments
    favorite-button.tsx                   → Heart toggle button
    vote-button.tsx                       → Vote/upvote button with count
    share-buttons.tsx                     → Social share buttons (FB, IG, copy link)
    referral-card.tsx                     → Referral code display + share
  admin/
    moderation-table.tsx                  → Pending comments table with approve/reject
```

---

## Task 1: Database Schema — Add Phase 3 Models

**Files:**
- Modify: `prisma/schema.prisma`
- Modify: `lib/constants.ts`

- [ ] **Step 1: Add CommentStatus enum and 5 new models to schema**

Append to `prisma/schema.prisma` after PushSubscription model:

```prisma
enum CommentStatus {
  PENDING
  APPROVED
  REJECTED
}

model Review {
  id        String   @id @default(cuid())
  userId    String
  dishId    String
  orderId   String
  rating    Int
  text      String
  photoUrl  String?
  createdAt DateTime @default(now())

  user  User  @relation("reviews", fields: [userId], references: [id])
  dish  Dish  @relation("reviews", fields: [dishId], references: [id])
  order Order @relation("reviews", fields: [orderId], references: [id])

  @@unique([userId, orderId])
}

model Comment {
  id        String        @id @default(cuid())
  userId    String
  dishId    String
  text      String
  status    CommentStatus @default(PENDING)
  createdAt DateTime      @default(now())

  user User @relation("comments", fields: [userId], references: [id])
  dish Dish @relation("comments", fields: [dishId], references: [id])
}

model DishVote {
  id        String   @id @default(cuid())
  userId    String
  dishId    String
  createdAt DateTime @default(now())

  user User @relation("dishVotes", fields: [userId], references: [id])
  dish Dish @relation("dishVotes", fields: [dishId], references: [id])

  @@unique([userId, dishId])
}

model Favorite {
  id        String   @id @default(cuid())
  userId    String
  dishId    String
  createdAt DateTime @default(now())

  user User @relation("favorites", fields: [userId], references: [id])
  dish Dish @relation("favorites", fields: [dishId], references: [id])

  @@unique([userId, dishId])
}

model Referral {
  id             String   @id @default(cuid())
  referrerUserId String
  referredUserId String
  completed      Boolean  @default(false)
  createdAt      DateTime @default(now())

  referrer User @relation("referralsGiven", fields: [referrerUserId], references: [id])
  referred User @relation("referralsReceived", fields: [referredUserId], references: [id])

  @@unique([referrerUserId, referredUserId])
}
```

- [ ] **Step 2: Add new relations to User model**

Add after the existing `pushSubscriptions` relation:
```prisma
  reviews           Review[]         @relation("reviews")
  comments          Comment[]        @relation("comments")
  dishVotes         DishVote[]       @relation("dishVotes")
  favorites         Favorite[]       @relation("favorites")
  referralsGiven    Referral[]       @relation("referralsGiven")
  referralsReceived Referral[]       @relation("referralsReceived")
```

- [ ] **Step 3: Add new relations to Dish model**

Add after the existing `menuSchedules` relation:
```prisma
  reviews   Review[]   @relation("reviews")
  comments  Comment[]  @relation("comments")
  dishVotes DishVote[] @relation("dishVotes")
  favorites Favorite[] @relation("favorites")
```

- [ ] **Step 4: Add new relation to Order model**

Add after the existing `orderItems` relation:
```prisma
  reviews Order[] @relation("reviews")
```

Wait — that's wrong. The relation name on the Order side should be:
```prisma
  reviews Review[] @relation("reviews")
```

- [ ] **Step 5: Run prisma generate and validate**

```bash
npx prisma generate && npx prisma validate
```

- [ ] **Step 6: Commit**

```bash
git add prisma/schema.prisma
git commit -m "feat(phase3): add Review, Comment, DishVote, Favorite, Referral models"
```

---

## Task 2: Reviews Module

**Files:**
- Create: `modules/social/reviews.ts`
- Test: `tests/modules/social/reviews.test.ts`

- [ ] **Step 1: Write review tests**

Create `tests/modules/social/reviews.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { calculateAverageRating, validateReviewInput } from "@/modules/social/reviews";

describe("review helpers", () => {
  it("calculateAverageRating returns correct average", () => {
    const reviews = [{ rating: 5 }, { rating: 4 }, { rating: 3 }];
    expect(calculateAverageRating(reviews)).toBe(4);
  });

  it("calculateAverageRating returns 0 for empty array", () => {
    expect(calculateAverageRating([])).toBe(0);
  });

  it("calculateAverageRating rounds to 1 decimal", () => {
    const reviews = [{ rating: 5 }, { rating: 4 }];
    expect(calculateAverageRating(reviews)).toBe(4.5);
  });

  it("validateReviewInput rejects rating below 1", () => {
    const result = validateReviewInput({ rating: 0, text: "Good" });
    expect(result.valid).toBe(false);
  });

  it("validateReviewInput rejects rating above 5", () => {
    const result = validateReviewInput({ rating: 6, text: "Good" });
    expect(result.valid).toBe(false);
  });

  it("validateReviewInput rejects empty text", () => {
    const result = validateReviewInput({ rating: 5, text: "" });
    expect(result.valid).toBe(false);
  });

  it("validateReviewInput accepts valid input", () => {
    const result = validateReviewInput({ rating: 5, text: "Delicious!" });
    expect(result.valid).toBe(true);
  });
});
```

- [ ] **Step 2: Implement reviews module**

Create `modules/social/reviews.ts`:
```ts
type RatingLike = { rating: number };
type ValidationResult = { valid: true } | { valid: false; error: string };

export function calculateAverageRating(reviews: RatingLike[]): number {
  if (reviews.length === 0) return 0;
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  return Math.round((sum / reviews.length) * 10) / 10;
}

export function validateReviewInput(input: { rating: number; text: string }): ValidationResult {
  if (input.rating < 1 || input.rating > 5) {
    return { valid: false, error: "Rating must be between 1 and 5" };
  }
  if (!input.text || input.text.trim().length === 0) {
    return { valid: false, error: "Review text is required" };
  }
  return { valid: true };
}

export async function createReview(data: {
  userId: string;
  dishId: string;
  orderId: string;
  rating: number;
  text: string;
  photoUrl?: string;
}) {
  const { prisma } = await import("@/lib/prisma");

  // Verify the order belongs to the user and is COMPLETED
  const order = await prisma.order.findUnique({
    where: { id: data.orderId },
    include: { orderItems: true },
  });

  if (!order || order.userId !== data.userId) {
    throw new Error("Order not found");
  }
  if (order.status !== "COMPLETED") {
    throw new Error("Can only review completed orders");
  }

  // Verify the dish was part of this order
  const hasDish = order.orderItems.some((item) => item.dishId === data.dishId);
  if (!hasDish) {
    throw new Error("This dish was not part of your order");
  }

  // Check for existing review
  const existing = await prisma.review.findUnique({
    where: { userId_orderId: { userId: data.userId, orderId: data.orderId } },
  });
  if (existing) {
    throw new Error("You already reviewed this order");
  }

  return prisma.review.create({
    data: {
      userId: data.userId,
      dishId: data.dishId,
      orderId: data.orderId,
      rating: data.rating,
      text: data.text,
      photoUrl: data.photoUrl,
    },
    include: {
      user: { select: { name: true, avatarUrl: true } },
    },
  });
}

export async function getReviewsForDish(dishId: string) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.review.findMany({
    where: { dishId },
    include: { user: { select: { name: true, avatarUrl: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getDishRatingStats(dishId: string) {
  const { prisma } = await import("@/lib/prisma");
  const reviews = await prisma.review.findMany({
    where: { dishId },
    select: { rating: true },
  });
  return {
    average: calculateAverageRating(reviews),
    count: reviews.length,
  };
}
```

- [ ] **Step 3: Run tests — all 7 should pass**

- [ ] **Step 4: Commit**

```bash
git add modules/social/reviews.ts tests/modules/social/
git commit -m "feat(phase3): reviews module with rating calculation and verified purchase validation"
```

---

## Task 3: Comments Module

**Files:**
- Create: `modules/social/comments.ts`
- Test: `tests/modules/social/comments.test.ts`

- [ ] **Step 1: Write comment tests**

Create `tests/modules/social/comments.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { validateCommentInput } from "@/modules/social/comments";

describe("comment helpers", () => {
  it("rejects empty text", () => {
    const result = validateCommentInput("");
    expect(result.valid).toBe(false);
  });

  it("rejects whitespace-only text", () => {
    const result = validateCommentInput("   ");
    expect(result.valid).toBe(false);
  });

  it("rejects text over 500 characters", () => {
    const result = validateCommentInput("a".repeat(501));
    expect(result.valid).toBe(false);
  });

  it("accepts valid text", () => {
    const result = validateCommentInput("This looks delicious!");
    expect(result.valid).toBe(true);
  });
});
```

- [ ] **Step 2: Implement comments module**

Create `modules/social/comments.ts`:
```ts
type ValidationResult = { valid: true } | { valid: false; error: string };

export function validateCommentInput(text: string): ValidationResult {
  if (!text || text.trim().length === 0) {
    return { valid: false, error: "Comment text is required" };
  }
  if (text.length > 500) {
    return { valid: false, error: "Comment must be under 500 characters" };
  }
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
    include: {
      user: { select: { name: true, email: true, avatarUrl: true } },
      dish: { select: { name: true } },
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function moderateComment(commentId: string, action: "APPROVED" | "REJECTED") {
  const { prisma } = await import("@/lib/prisma");
  return prisma.comment.update({
    where: { id: commentId },
    data: { status: action },
  });
}
```

- [ ] **Step 3: Run tests — all 4 should pass**

- [ ] **Step 4: Commit**

```bash
git add modules/social/comments.ts tests/modules/social/comments.test.ts
git commit -m "feat(phase3): comments module with pre-moderation and validation"
```

---

## Task 4: Favorites, Voting, Repeat Order Modules

**Files:**
- Create: `modules/social/favorites.ts`
- Create: `modules/social/voting.ts`
- Create: `modules/ordering/repeat.ts`
- Test: `tests/modules/social/favorites.test.ts`

- [ ] **Step 1: Write favorites test**

Create `tests/modules/social/favorites.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { isFavorited } from "@/modules/social/favorites";

describe("favorites helpers", () => {
  it("isFavorited returns true when dish is in favorites list", () => {
    const favorites = [{ dishId: "d1" }, { dishId: "d2" }];
    expect(isFavorited(favorites, "d1")).toBe(true);
  });

  it("isFavorited returns false when dish is not in list", () => {
    const favorites = [{ dishId: "d1" }];
    expect(isFavorited(favorites, "d2")).toBe(false);
  });

  it("isFavorited returns false for empty list", () => {
    expect(isFavorited([], "d1")).toBe(false);
  });
});
```

- [ ] **Step 2: Implement favorites module**

Create `modules/social/favorites.ts`:
```ts
export function isFavorited(favorites: { dishId: string }[], dishId: string): boolean {
  return favorites.some((f) => f.dishId === dishId);
}

export async function toggleFavorite(userId: string, dishId: string): Promise<{ favorited: boolean }> {
  const { prisma } = await import("@/lib/prisma");
  const existing = await prisma.favorite.findUnique({
    where: { userId_dishId: { userId, dishId } },
  });

  if (existing) {
    await prisma.favorite.delete({ where: { id: existing.id } });
    return { favorited: false };
  }

  await prisma.favorite.create({ data: { userId, dishId } });
  return { favorited: true };
}

export async function getUserFavorites(userId: string) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.favorite.findMany({
    where: { userId },
    include: { dish: true },
    orderBy: { createdAt: "desc" },
  });
}
```

- [ ] **Step 3: Implement voting module**

Create `modules/social/voting.ts`:
```ts
export async function toggleVote(userId: string, dishId: string): Promise<{ voted: boolean }> {
  const { prisma } = await import("@/lib/prisma");
  const existing = await prisma.dishVote.findUnique({
    where: { userId_dishId: { userId, dishId } },
  });

  if (existing) {
    await prisma.dishVote.delete({ where: { id: existing.id } });
    return { voted: false };
  }

  await prisma.dishVote.create({ data: { userId, dishId } });
  return { voted: true };
}

export async function getVoteCount(dishId: string): Promise<number> {
  const { prisma } = await import("@/lib/prisma");
  return prisma.dishVote.count({ where: { dishId } });
}

export async function getUserVotes(userId: string): Promise<string[]> {
  const { prisma } = await import("@/lib/prisma");
  const votes = await prisma.dishVote.findMany({
    where: { userId },
    select: { dishId: true },
  });
  return votes.map((v) => v.dishId);
}
```

- [ ] **Step 4: Implement repeat order module**

Create `modules/ordering/repeat.ts`:
```ts
export async function getRepeatOrderItems(orderId: string, userId: string) {
  const { prisma } = await import("@/lib/prisma");

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { orderItems: { include: { dish: true } } },
  });

  if (!order || order.userId !== userId) {
    throw new Error("Order not found");
  }

  // Return cart-compatible items, filtering to available dishes
  return order.orderItems
    .filter((item) => item.dish.available)
    .map((item) => ({
      dishId: item.dishId,
      name: item.dish.name,
      price: Number(item.dish.price),
      quantity: item.quantity,
      imageUrl: item.dish.imageUrl,
    }));
}
```

- [ ] **Step 5: Run tests — all 3 should pass**

- [ ] **Step 6: Commit**

```bash
git add modules/social/favorites.ts modules/social/voting.ts modules/ordering/repeat.ts tests/modules/social/favorites.test.ts
git commit -m "feat(phase3): favorites toggle, dish voting, repeat order module"
```

---

## Task 5: Referral Module

**Files:**
- Create: `modules/referral/referrals.ts`
- Test: `tests/modules/referral/referrals.test.ts`

- [ ] **Step 1: Write referral tests**

Create `tests/modules/referral/referrals.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { isValidReferralCode } from "@/modules/referral/referrals";

describe("referral helpers", () => {
  it("rejects empty referral code", () => {
    expect(isValidReferralCode("")).toBe(false);
  });

  it("rejects whitespace-only code", () => {
    expect(isValidReferralCode("   ")).toBe(false);
  });

  it("accepts non-empty code", () => {
    expect(isValidReferralCode("abc123")).toBe(true);
  });
});
```

- [ ] **Step 2: Implement referrals module**

Create `modules/referral/referrals.ts`:
```ts
export function isValidReferralCode(code: string): boolean {
  return code.trim().length > 0;
}

export async function validateAndGetReferrer(referralCode: string) {
  const { prisma } = await import("@/lib/prisma");
  const referrer = await prisma.user.findUnique({
    where: { referralCode },
    select: { id: true, name: true, referralCode: true },
  });
  return referrer;
}

export async function trackReferral(referrerUserId: string, referredUserId: string) {
  const { prisma } = await import("@/lib/prisma");

  // Don't allow self-referral
  if (referrerUserId === referredUserId) {
    throw new Error("Cannot refer yourself");
  }

  // Check if already referred
  const existing = await prisma.referral.findUnique({
    where: { referrerUserId_referredUserId: { referrerUserId, referredUserId } },
  });
  if (existing) return existing;

  return prisma.referral.create({
    data: { referrerUserId, referredUserId },
  });
}

export async function completeReferral(referredUserId: string) {
  const { prisma } = await import("@/lib/prisma");

  // Mark referral as completed (triggered when referred user completes first order)
  const referral = await prisma.referral.findFirst({
    where: { referredUserId, completed: false },
  });

  if (!referral) return null;

  return prisma.referral.update({
    where: { id: referral.id },
    data: { completed: true },
  });

  // Note: Voucher generation for both parties will be wired in Phase 4
}

export async function getReferralStats(userId: string) {
  const { prisma } = await import("@/lib/prisma");
  const [total, completed] = await Promise.all([
    prisma.referral.count({ where: { referrerUserId: userId } }),
    prisma.referral.count({ where: { referrerUserId: userId, completed: true } }),
  ]);
  return { total, completed };
}
```

- [ ] **Step 3: Run tests — all 3 should pass**

- [ ] **Step 4: Commit**

```bash
git add modules/referral/ tests/modules/referral/
git commit -m "feat(phase3): referral module with tracking and validation"
```

---

## Task 6: Review Request Email + Inngest Event

**Files:**
- Create: `emails/review-request.tsx`
- Create: `inngest/functions/review-events.ts`
- Modify: `modules/email/templates.ts`
- Modify: `inngest/functions/order-events.ts`
- Modify: `app/api/inngest/route.ts`

- [ ] **Step 1: Create review-request email template**

Create `emails/review-request.tsx`:
```tsx
import { Heading, Text, Section, Button } from "@react-email/components";
import { BaseLayout } from "./base-layout";

type Props = { customerName: string; dishName: string; reviewUrl: string };

export function ReviewRequest({ customerName, dishName, reviewUrl }: Props) {
  return (
    <BaseLayout preview={`How was your ${dishName}?`}>
      <Heading style={{ fontSize: "24px", color: "#073B4C", margin: "0 0 16px" }}>
        How was your meal? 🍽
      </Heading>
      <Text style={{ fontSize: "16px", color: "#073B4C", lineHeight: "1.6" }}>
        Hi {customerName}, we hope you enjoyed your <strong>{dishName}</strong>!
        Your feedback helps us keep cooking the best bowls.
      </Text>
      <Section style={{ textAlign: "center", margin: "24px 0" }}>
        <Button
          href={reviewUrl}
          style={{
            backgroundColor: "#FF6B35", color: "#FFFFFF", padding: "14px 28px",
            borderRadius: "12px", fontSize: "16px", fontWeight: "600", textDecoration: "none",
          }}
        >
          Leave a Review
        </Button>
      </Section>
      <Text style={{ fontSize: "13px", color: "#8B9DAF", textAlign: "center" }}>
        It only takes a minute — and you can add a photo!
      </Text>
    </BaseLayout>
  );
}

export default ReviewRequest;
```

- [ ] **Step 2: Add review-request to template registry**

Add to the TEMPLATES object in `modules/email/templates.ts`:
```ts
  "review-request": {
    subject: "How was your meal? 🍽",
    category: "review",
    component: "emails/review-request",
  },
```

- [ ] **Step 3: Create review events Inngest function**

Create `inngest/functions/review-events.ts`:
```ts
import { inngest } from "../client";

export const onOrderCompletedReviewRequest = inngest.createFunction(
  {
    id: "on-order-completed-review-request",
    name: "Send Review Request After Order Completed",
  },
  { event: "order/completed" },
  async ({ event, step }) => {
    const { orderId, userId, userEmail, userName, dishNames } = event.data;
    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

    // Wait 2 hours before sending review request
    await step.sleep("wait-before-review-request", "2h");

    // Send review request email for the first dish
    const dishName = dishNames?.[0] ?? "your meal";

    await step.sendEvent("send-review-request-email", {
      name: "email/send",
      data: {
        to: userEmail,
        toUserId: userId,
        templateName: "review-request",
        templateProps: {
          customerName: userName,
          dishName,
          reviewUrl: `${baseUrl}/orders/${orderId}`,
        },
      },
    });
  },
);
```

- [ ] **Step 4: Wire order.completed event in order-events.ts**

Read `inngest/functions/order-events.ts`. The `onOrderReady` function currently fires when order status becomes READY. We need to add a new event emission when an order is COMPLETED.

Modify `modules/ordering/orders.ts` — in the `updateOrderStatus` function, add handling for COMPLETED status alongside the existing READY/CANCELLED handling:

```ts
if (newStatus === "COMPLETED") {
  const { inngest } = await import("@/inngest/client");
  const orderWithDetails = await prisma.order.findUnique({
    where: { id: orderId },
    include: { user: true, orderItems: { include: { dish: true } } },
  });
  if (orderWithDetails) {
    await inngest.send({
      name: "order/completed",
      data: {
        orderId,
        userId: orderWithDetails.userId,
        userEmail: orderWithDetails.user.email,
        userName: orderWithDetails.user.name,
        dishNames: orderWithDetails.orderItems.map((i) => i.dish.name),
      },
    });
  }
}
```

- [ ] **Step 5: Register new function in Inngest serve route**

Modify `app/api/inngest/route.ts` — add import and register:
```ts
import { onOrderCompletedReviewRequest } from "@/inngest/functions/review-events";

// Add to functions array:
// onOrderCompletedReviewRequest
```

- [ ] **Step 6: Commit**

```bash
git add emails/review-request.tsx inngest/functions/review-events.ts modules/email/templates.ts modules/ordering/orders.ts app/api/inngest/route.ts
git commit -m "feat(phase3): review request email template and Inngest event for order completion"
```

---

## Task 7: Social API Routes

**Files:**
- Create: `app/api/reviews/route.ts`
- Create: `app/api/comments/route.ts`
- Create: `app/api/comments/moderate/route.ts`
- Create: `app/api/favorites/route.ts`
- Create: `app/api/votes/route.ts`
- Create: `app/api/referrals/route.ts`
- Create: `app/api/orders/repeat/route.ts`

- [ ] **Step 1: Create reviews API**

Create `app/api/reviews/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { createReview, getReviewsForDish, getDishRatingStats, validateReviewInput } from "@/modules/social/reviews";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const dishId = searchParams.get("dishId");
  if (!dishId) return NextResponse.json({ error: "dishId required" }, { status: 400 });

  const [reviews, stats] = await Promise.all([
    getReviewsForDish(dishId),
    getDishRatingStats(dishId),
  ]);

  return NextResponse.json({ reviews, ...stats });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const validation = validateReviewInput({ rating: body.rating, text: body.text });
  if (!validation.valid) return NextResponse.json({ error: validation.error }, { status: 400 });

  try {
    const review = await createReview({
      userId: session.user.id,
      dishId: body.dishId,
      orderId: body.orderId,
      rating: body.rating,
      text: body.text,
      photoUrl: body.photoUrl,
    });
    return NextResponse.json(review, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
```

- [ ] **Step 2: Create comments API**

Create `app/api/comments/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { createComment, getApprovedComments, validateCommentInput } from "@/modules/social/comments";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const dishId = searchParams.get("dishId");
  if (!dishId) return NextResponse.json({ error: "dishId required" }, { status: 400 });

  const comments = await getApprovedComments(dishId);
  return NextResponse.json(comments);
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { dishId, text } = await request.json();
  const validation = validateCommentInput(text ?? "");
  if (!validation.valid) return NextResponse.json({ error: validation.error }, { status: 400 });

  const comment = await createComment({ userId: session.user.id, dishId, text });
  return NextResponse.json(comment, { status: 201 });
}
```

Create `app/api/comments/moderate/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { getPendingComments, moderateComment } from "@/modules/social/comments";

export async function GET() {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const comments = await getPendingComments();
  return NextResponse.json(comments);
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { commentId, action } = await request.json();
  if (!["APPROVED", "REJECTED"].includes(action)) {
    return NextResponse.json({ error: "Action must be APPROVED or REJECTED" }, { status: 400 });
  }

  const comment = await moderateComment(commentId, action);
  return NextResponse.json(comment);
}
```

- [ ] **Step 3: Create favorites, votes, referrals, repeat order APIs**

Create `app/api/favorites/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { toggleFavorite, getUserFavorites } from "@/modules/social/favorites";

export async function GET() {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const favorites = await getUserFavorites(session.user.id);
  return NextResponse.json(favorites);
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { dishId } = await request.json();
  if (!dishId) return NextResponse.json({ error: "dishId required" }, { status: 400 });
  const result = await toggleFavorite(session.user.id, dishId);
  return NextResponse.json(result);
}
```

Create `app/api/votes/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { toggleVote, getVoteCount, getUserVotes } from "@/modules/social/voting";

export async function GET(request: NextRequest) {
  const session = await getSession();
  const { searchParams } = request.nextUrl;
  const dishId = searchParams.get("dishId");

  if (dishId) {
    const count = await getVoteCount(dishId);
    return NextResponse.json({ dishId, count });
  }

  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const votes = await getUserVotes(session.user.id);
  return NextResponse.json({ votes });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { dishId } = await request.json();
  if (!dishId) return NextResponse.json({ error: "dishId required" }, { status: 400 });
  const result = await toggleVote(session.user.id, dishId);
  return NextResponse.json(result);
}
```

Create `app/api/referrals/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { validateAndGetReferrer, trackReferral, getReferralStats, isValidReferralCode } from "@/modules/referral/referrals";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");

  if (code) {
    if (!isValidReferralCode(code)) return NextResponse.json({ error: "Invalid code" }, { status: 400 });
    const referrer = await validateAndGetReferrer(code);
    if (!referrer) return NextResponse.json({ error: "Referral code not found" }, { status: 404 });
    return NextResponse.json({ referrer: { name: referrer.name } });
  }

  const stats = await getReferralStats(session.user.id);
  return NextResponse.json(stats);
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { referralCode } = await request.json();
  const referrer = await validateAndGetReferrer(referralCode);
  if (!referrer) return NextResponse.json({ error: "Invalid referral code" }, { status: 404 });

  try {
    const referral = await trackReferral(referrer.id, session.user.id);
    return NextResponse.json(referral, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
```

Create `app/api/orders/repeat/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { getRepeatOrderItems } from "@/modules/ordering/repeat";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orderId } = await request.json();
  if (!orderId) return NextResponse.json({ error: "orderId required" }, { status: 400 });

  try {
    const items = await getRepeatOrderItems(orderId, session.user.id);
    return NextResponse.json({ items });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
```

- [ ] **Step 4: Commit**

```bash
git add app/api/reviews/ app/api/comments/ app/api/favorites/ app/api/votes/ app/api/referrals/ app/api/orders/repeat/
git commit -m "feat(phase3): social API routes — reviews, comments, favorites, votes, referrals, repeat order"
```

---

## Task 8: Social UI Components

**Files:**
- Create: `components/social/star-rating.tsx`
- Create: `components/social/review-card.tsx`
- Create: `components/social/review-form.tsx`
- Create: `components/social/review-list.tsx`
- Create: `components/social/comment-card.tsx`
- Create: `components/social/comment-form.tsx`
- Create: `components/social/comment-list.tsx`
- Create: `components/social/favorite-button.tsx`
- Create: `components/social/vote-button.tsx`
- Create: `components/social/share-buttons.tsx`
- Create: `components/social/referral-card.tsx`
- Create: `components/admin/moderation-table.tsx`

- [ ] **Step 1: Create star rating component**

Create `components/social/star-rating.tsx`:
```tsx
"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

type StarRatingProps = {
  value: number;
  onChange?: (value: number) => void;
  readonly?: boolean;
  size?: "sm" | "md" | "lg";
};

const sizeMap = { sm: "text-lg", md: "text-2xl", lg: "text-3xl" };

export function StarRating({ value, onChange, readonly = false, size = "md" }: StarRatingProps) {
  const [hovered, setHovered] = useState(0);

  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onClick={() => onChange?.(star)}
          onMouseEnter={() => !readonly && setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          className={cn(
            sizeMap[size],
            "transition-transform",
            !readonly && "cursor-pointer hover:scale-110",
            readonly && "cursor-default",
          )}
        >
          {star <= (hovered || value) ? "⭐" : "☆"}
        </button>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Create review card and list**

Create `components/social/review-card.tsx`:
```tsx
import Image from "next/image";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { StarRating } from "./star-rating";
import { formatDate } from "@/lib/utils";

type ReviewCardProps = {
  review: {
    id: string; rating: number; text: string; photoUrl: string | null;
    createdAt: string; user: { name: string; avatarUrl: string | null };
  };
};

export function ReviewCard({ review }: ReviewCardProps) {
  return (
    <Card className="p-4">
      <div className="flex items-start gap-3">
        <Avatar name={review.user.name} src={review.user.avatarUrl} size="sm" />
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <p className="font-semibold text-sm">{review.user.name}</p>
            <p className="text-xs text-muted">{formatDate(review.createdAt)}</p>
          </div>
          <StarRating value={review.rating} readonly size="sm" />
          <p className="text-sm text-foreground mt-2">{review.text}</p>
          {review.photoUrl && (
            <div className="relative h-48 mt-3 rounded-xl overflow-hidden">
              <Image src={review.photoUrl} alt="Review photo" fill className="object-cover" sizes="(max-width: 640px) 100vw, 50vw" />
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
```

Create `components/social/review-list.tsx`:
```tsx
"use client";

import { useState, useEffect } from "react";
import { ReviewCard } from "./review-card";
import { StarRating } from "./star-rating";

type ReviewListProps = { dishId: string };

export function ReviewList({ dishId }: ReviewListProps) {
  const [reviews, setReviews] = useState<any[]>([]);
  const [average, setAverage] = useState(0);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/reviews?dishId=${dishId}`)
      .then((r) => r.json())
      .then((data) => {
        setReviews(data.reviews ?? []);
        setAverage(data.average ?? 0);
        setCount(data.count ?? 0);
      })
      .finally(() => setLoading(false));
  }, [dishId]);

  if (loading) return <p className="text-muted text-sm">Loading reviews...</p>;

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <StarRating value={Math.round(average)} readonly size="md" />
        <span className="font-heading font-bold text-lg">{average}</span>
        <span className="text-muted text-sm">({count} review{count !== 1 ? "s" : ""})</span>
      </div>
      {reviews.length === 0 ? (
        <p className="text-muted text-sm">No reviews yet. Be the first!</p>
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => <ReviewCard key={r.id} review={r} />)}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Create review form**

Create `components/social/review-form.tsx`:
```tsx
"use client";

import { useState } from "react";
import { StarRating } from "./star-rating";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ScreenshotUpload } from "@/components/payment/screenshot-upload";
import toast from "react-hot-toast";

type ReviewFormProps = {
  dishId: string;
  orderId: string;
  onSubmitted: () => void;
};

export function ReviewForm({ dishId, orderId, onSubmitted }: ReviewFormProps) {
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (rating === 0) { toast.error("Please select a rating"); return; }
    if (!text.trim()) { toast.error("Please write a review"); return; }

    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dishId, orderId, rating, text, photoUrl }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error);
      }
      toast.success("Review submitted! 🎉");
      onSubmitted();
    } catch (error: any) {
      toast.error(error.message ?? "Failed to submit review");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="p-4">
      <h3 className="font-heading font-bold mb-3">Leave a Review</h3>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="text-sm font-medium block mb-1">Rating</label>
          <StarRating value={rating} onChange={setRating} size="lg" />
        </div>
        <div>
          <label className="text-sm font-medium block mb-1">Your Review</label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground placeholder:text-muted outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            placeholder="How was the dish?"
          />
        </div>
        <div>
          <label className="text-sm font-medium block mb-1">Photo (optional)</label>
          <ScreenshotUpload onUpload={setPhotoUrl} />
        </div>
        <Button type="submit" className="w-full" loading={submitting}>Submit Review</Button>
      </form>
    </Card>
  );
}
```

Note: We're reusing the `ScreenshotUpload` component from Phase 1's payment module for photo uploads. The upload folder will need to be "reviews" — the component posts to `/api/upload` which accepts "reviews" as a valid folder.

- [ ] **Step 4: Create comment components**

Create `components/social/comment-card.tsx`:
```tsx
import { Avatar } from "@/components/ui/avatar";
import { formatDate } from "@/lib/utils";

type CommentCardProps = {
  comment: {
    id: string; text: string; createdAt: string;
    user: { name: string; avatarUrl: string | null };
  };
};

export function CommentCard({ comment }: CommentCardProps) {
  return (
    <div className="flex gap-3 py-3 border-b border-border last:border-0">
      <Avatar name={comment.user.name} src={comment.user.avatarUrl} size="sm" />
      <div>
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold">{comment.user.name}</p>
          <p className="text-xs text-muted">{formatDate(comment.createdAt)}</p>
        </div>
        <p className="text-sm text-foreground mt-1">{comment.text}</p>
      </div>
    </div>
  );
}
```

Create `components/social/comment-form.tsx`:
```tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import toast from "react-hot-toast";

type CommentFormProps = { dishId: string; onSubmitted: () => void };

export function CommentForm({ dishId, onSubmitted }: CommentFormProps) {
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dishId, text }),
      });
      if (!res.ok) throw new Error();
      toast.success("Comment submitted for approval!");
      setText("");
      onSubmitted();
    } catch {
      toast.error("Failed to submit comment");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Add a comment..."
        maxLength={500}
        className="flex-1 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground placeholder:text-muted outline-none focus:border-primary"
      />
      <Button type="submit" size="sm" loading={submitting} disabled={!text.trim()}>Post</Button>
    </form>
  );
}
```

Create `components/social/comment-list.tsx`:
```tsx
"use client";

import { useState, useEffect } from "react";
import { CommentCard } from "./comment-card";
import { CommentForm } from "./comment-form";

type CommentListProps = { dishId: string };

export function CommentList({ dishId }: CommentListProps) {
  const [comments, setComments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  function fetchComments() {
    fetch(`/api/comments?dishId=${dishId}`)
      .then((r) => r.json())
      .then(setComments)
      .finally(() => setLoading(false));
  }

  useEffect(() => { fetchComments(); }, [dishId]);

  return (
    <div>
      <CommentForm dishId={dishId} onSubmitted={fetchComments} />
      <div className="mt-4">
        {loading ? (
          <p className="text-muted text-sm">Loading comments...</p>
        ) : comments.length === 0 ? (
          <p className="text-muted text-sm">No comments yet.</p>
        ) : (
          comments.map((c) => <CommentCard key={c.id} comment={c} />)
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Create favorite, vote, share, referral components**

Create `components/social/favorite-button.tsx`:
```tsx
"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

type FavoriteButtonProps = { dishId: string; initialFavorited: boolean };

export function FavoriteButton({ dishId, initialFavorited }: FavoriteButtonProps) {
  const [favorited, setFavorited] = useState(initialFavorited);
  const [loading, setLoading] = useState(false);

  async function handleToggle() {
    setLoading(true);
    try {
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dishId }),
      });
      const data = await res.json();
      setFavorited(data.favorited);
      toast.success(data.favorited ? "Added to favorites!" : "Removed from favorites");
    } catch {
      toast.error("Failed to update favorite");
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.button
      onClick={handleToggle}
      disabled={loading}
      whileTap={{ scale: 0.8 }}
      className="text-2xl transition-transform"
      aria-label={favorited ? "Remove from favorites" : "Add to favorites"}
    >
      {favorited ? "❤️" : "🤍"}
    </motion.button>
  );
}
```

Create `components/social/vote-button.tsx`:
```tsx
"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";

type VoteButtonProps = { dishId: string; initialVoted: boolean; initialCount: number };

export function VoteButton({ dishId, initialVoted, initialCount }: VoteButtonProps) {
  const [voted, setVoted] = useState(initialVoted);
  const [count, setCount] = useState(initialCount);

  async function handleToggle() {
    const res = await fetch("/api/votes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dishId }),
    });
    const data = await res.json();
    setVoted(data.voted);
    setCount((prev) => prev + (data.voted ? 1 : -1));
  }

  return (
    <motion.div whileTap={{ scale: 0.95 }}>
      <Button
        variant={voted ? "primary" : "outline"}
        size="sm"
        onClick={handleToggle}
      >
        👍 {count}
      </Button>
    </motion.div>
  );
}
```

Create `components/social/share-buttons.tsx`:
```tsx
"use client";

import { Button } from "@/components/ui/button";
import toast from "react-hot-toast";

type ShareButtonsProps = {
  title: string;
  url: string;
};

export function ShareButtons({ title, url }: ShareButtonsProps) {
  const fullUrl = typeof window !== "undefined" ? `${window.location.origin}${url}` : url;
  const encodedUrl = encodeURIComponent(fullUrl);
  const encodedTitle = encodeURIComponent(title);

  function copyLink() {
    navigator.clipboard.writeText(fullUrl);
    toast.success("Link copied!");
  }

  return (
    <div className="flex gap-2">
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <Button variant="outline" size="sm">📘 Facebook</Button>
      </a>
      <a
        href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <Button variant="outline" size="sm">🐦 Twitter</Button>
      </a>
      <Button variant="outline" size="sm" onClick={copyLink}>🔗 Copy Link</Button>
    </div>
  );
}
```

Create `components/social/referral-card.tsx`:
```tsx
"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import toast from "react-hot-toast";

type ReferralCardProps = { referralCode: string };

export function ReferralCard({ referralCode }: ReferralCardProps) {
  const [stats, setStats] = useState({ total: 0, completed: 0 });

  useEffect(() => {
    fetch("/api/referrals")
      .then((r) => r.json())
      .then(setStats);
  }, []);

  function copyCode() {
    navigator.clipboard.writeText(referralCode);
    toast.success("Referral code copied!");
  }

  function shareLink() {
    const url = `${window.location.origin}/register?ref=${referralCode}`;
    navigator.clipboard.writeText(url);
    toast.success("Referral link copied!");
  }

  return (
    <Card className="p-4">
      <h3 className="font-heading font-bold mb-2">Invite Friends</h3>
      <p className="text-sm text-muted mb-3">
        Share your referral code and you&apos;ll both get a reward when they order!
      </p>
      <div className="flex items-center gap-2 mb-3">
        <code className="flex-1 bg-surface-hover border border-border rounded-xl px-4 py-2 font-mono font-bold text-primary text-center">
          {referralCode}
        </code>
        <Button size="sm" variant="outline" onClick={copyCode}>Copy</Button>
      </div>
      <Button size="sm" className="w-full" onClick={shareLink}>Share Referral Link</Button>
      <div className="flex gap-4 mt-3 text-sm text-muted">
        <span>Invited: {stats.total}</span>
        <span>Completed: {stats.completed}</span>
      </div>
    </Card>
  );
}
```

- [ ] **Step 6: Create moderation table**

Create `components/admin/moderation-table.tsx`:
```tsx
"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import toast from "react-hot-toast";

type PendingComment = {
  id: string; text: string; createdAt: string;
  user: { name: string; email: string; avatarUrl: string | null };
  dish: { name: string };
};

type Props = { comments: PendingComment[]; onRefresh: () => void };

export function ModerationTable({ comments, onRefresh }: Props) {
  const [acting, setActing] = useState<string | null>(null);

  async function handleModerate(commentId: string, action: "APPROVED" | "REJECTED") {
    setActing(commentId);
    try {
      const res = await fetch("/api/comments/moderate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commentId, action }),
      });
      if (!res.ok) throw new Error();
      toast.success(`Comment ${action.toLowerCase()}`);
      onRefresh();
    } catch {
      toast.error("Failed to moderate comment");
    } finally {
      setActing(null);
    }
  }

  if (comments.length === 0) {
    return <p className="text-center text-muted py-8">No pending comments!</p>;
  }

  return (
    <div className="space-y-3">
      {comments.map((comment) => (
        <div key={comment.id} className="flex items-start gap-3 p-4 border border-border rounded-2xl bg-surface">
          <Avatar name={comment.user.name} src={comment.user.avatarUrl} size="sm" />
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <p className="text-sm font-semibold">{comment.user.name}</p>
              <Badge variant="info">{comment.dish.name}</Badge>
              <span className="text-xs text-muted">{formatDate(comment.createdAt)}</span>
            </div>
            <p className="text-sm text-foreground">{comment.text}</p>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button size="sm" variant="primary" loading={acting === comment.id}
              onClick={() => handleModerate(comment.id, "APPROVED")}>Approve</Button>
            <Button size="sm" variant="danger" loading={acting === comment.id}
              onClick={() => handleModerate(comment.id, "REJECTED")}>Reject</Button>
          </div>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 7: Commit**

```bash
git add components/social/ components/admin/moderation-table.tsx
git commit -m "feat(phase3): social UI components — reviews, comments, favorites, voting, sharing, referrals, moderation"
```

---

## Task 9: Pages — Dish Detail, Favorites, Moderation

**Files:**
- Create: `app/(public)/menu/[id]/page.tsx`
- Create: `app/(customer)/favorites/page.tsx`
- Create: `app/(admin)/moderation/page.tsx`
- Modify: `components/layouts/admin-sidebar.tsx` — add Moderation nav item
- Modify: `components/layouts/customer-nav.tsx` — add Favorites nav link
- Modify: `components/orders/order-card.tsx` — add repeat order button
- Modify: `app/(customer)/orders/[id]/page.tsx` — add review form for completed orders

- [ ] **Step 1: Create dish detail page**

Create `app/(public)/menu/[id]/page.tsx`:
```tsx
import { notFound } from "next/navigation";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { TagBadge } from "@/components/menu/tag-badge";
import { ReviewList } from "@/components/social/review-list";
import { CommentList } from "@/components/social/comment-list";
import { ShareButtons } from "@/components/social/share-buttons";
import { formatCurrency } from "@/lib/utils";

export default async function DishDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { prisma } = await import("@/lib/prisma");

  const dish = await prisma.dish.findUnique({ where: { id } });
  if (!dish) notFound();

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
        <div className="relative h-80 rounded-2xl overflow-hidden">
          <Image src={dish.imageUrl} alt={dish.name} fill className="object-cover" sizes="(max-width: 768px) 100vw, 50vw" />
        </div>
        <div>
          <h1 className="font-heading font-bold text-3xl mb-2">{dish.name}</h1>
          <span className="text-2xl font-heading font-bold text-primary">{formatCurrency(Number(dish.price))}</span>
          <p className="text-muted mt-4 leading-relaxed">{dish.description}</p>
          <div className="flex flex-wrap gap-1.5 mt-4">
            {dish.tags.map((tag) => <TagBadge key={tag} tag={tag} />)}
          </div>
          <p className="text-sm text-muted mt-4"><strong>Ingredients:</strong> {dish.ingredients}</p>
          <div className="mt-6">
            <ShareButtons title={`${dish.name} at Roaster Tan`} url={`/menu/${dish.id}`} />
          </div>
        </div>
      </div>

      <section className="mb-12">
        <h2 className="font-heading font-bold text-2xl mb-4">Reviews</h2>
        <ReviewList dishId={dish.id} />
      </section>

      <section>
        <h2 className="font-heading font-bold text-2xl mb-4">Comments</h2>
        <CommentList dishId={dish.id} />
      </section>
    </div>
  );
}
```

- [ ] **Step 2: Create favorites page**

Create `app/(customer)/favorites/page.tsx`:
```tsx
"use client";

import { useState, useEffect } from "react";
import { DishCard } from "@/components/menu/dish-card";
import { motion } from "framer-motion";

export default function FavoritesPage() {
  const [favorites, setFavorites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/favorites")
      .then((r) => r.json())
      .then(setFavorites)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-center text-muted py-12">Loading favorites...</p>;

  return (
    <div>
      <h1 className="font-heading font-bold text-3xl mb-6">My Favorites</h1>
      {favorites.length === 0 ? (
        <div className="text-center py-16 text-muted">
          <div className="text-4xl mb-4">🤍</div>
          <p className="text-lg">No favorites yet</p>
          <p className="text-sm">Heart a dish to save it here!</p>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {favorites.map((fav: any) => (
            <DishCard
              key={fav.id}
              dish={{
                id: fav.dish.id,
                name: fav.dish.name,
                description: fav.dish.description,
                imageUrl: fav.dish.imageUrl,
                price: Number(fav.dish.price),
                tags: fav.dish.tags,
              }}
              remaining={null}
              soldOut={!fav.dish.available}
            />
          ))}
        </motion.div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Create moderation page**

Create `app/(admin)/moderation/page.tsx`:
```tsx
"use client";

import { useState, useEffect } from "react";
import { ModerationTable } from "@/components/admin/moderation-table";

export default function ModerationPage() {
  const [comments, setComments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  function fetchPending() {
    fetch("/api/comments/moderate")
      .then((r) => r.json())
      .then(setComments)
      .finally(() => setLoading(false));
  }

  useEffect(() => { fetchPending(); }, []);

  return (
    <div>
      <h1 className="font-heading font-bold text-3xl mb-6">Comment Moderation</h1>
      <p className="text-muted mb-6">{comments.length} comment{comments.length !== 1 ? "s" : ""} pending approval</p>
      {loading ? (
        <p className="text-muted">Loading...</p>
      ) : (
        <ModerationTable comments={comments} onRefresh={fetchPending} />
      )}
    </div>
  );
}
```

- [ ] **Step 4: Add Moderation and Favorites nav items**

Modify `components/layouts/admin-sidebar.tsx` — add to NAV_ITEMS:
```tsx
{ href: "/admin/moderation", label: "Moderation", icon: "🛡" },
```

Modify `components/layouts/customer-nav.tsx` — add Favorites link after Chat for logged-in users:
```tsx
<Link href="/favorites" className={cn("text-sm font-medium transition-colors",
  pathname === "/favorites" ? "text-primary" : "text-muted hover:text-foreground")}>
  Favorites
</Link>
```

- [ ] **Step 5: Commit**

```bash
git add app/(public)/menu/[id]/ app/(customer)/favorites/ app/(admin)/moderation/ components/layouts/ components/orders/
git commit -m "feat(phase3): dish detail page, favorites page, moderation page, nav updates"
```

---

## Task 10: Run All Tests & Final Verification

- [ ] **Step 1: Run all tests**

```bash
npx vitest run
```

Expected: All tests pass (Phase 1: 39 + Phase 2: 15 + Phase 3: reviews 7, comments 4, favorites 3, referrals 3 = ~71 total).

- [ ] **Step 2: Validate Prisma schema**

```bash
npx prisma validate && npx prisma generate
```

- [ ] **Step 3: Commit any fixes**

```bash
git add -A
git commit -m "feat(phase3): Phase 3 complete — reviews, comments, favorites, voting, referrals, social sharing"
```

---

## Summary

**10 tasks** covering the complete Phase 3 Social & Engagement system:

| # | Task | What it builds |
|---|------|---------------|
| 1 | Database Schema | 5 new models (Review, Comment, DishVote, Favorite, Referral) + CommentStatus enum |
| 2 | Reviews Module | Verified purchase reviews, rating calculation, validation (7 tests) |
| 3 | Comments Module | Pre-moderated comments, approve/reject flow (4 tests) |
| 4 | Favorites/Voting/Repeat | Toggle favorites, dish voting, repeat order clone (3 tests) |
| 5 | Referral Module | Referral tracking, code validation, stats (3 tests) |
| 6 | Review Request Email | React Email template + Inngest event on order completion |
| 7 | Social API Routes | 7 API routes: reviews, comments, moderation, favorites, votes, referrals, repeat |
| 8 | Social UI Components | 12 components: stars, reviews, comments, favorites, votes, sharing, referrals, moderation |
| 9 | Pages | Dish detail page, favorites page, moderation page, nav updates |
| 10 | Final Verification | Tests, prisma validate |
