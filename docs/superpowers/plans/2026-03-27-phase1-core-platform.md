# Phase 1: Core Platform Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a fully functional cloud canteen ordering platform with auth, menu display, cart, checkout, payment (GCash QR + Cash on Pickup), real-time order tracking, customer dashboard, admin dashboard, and Filipino Street Food UI theme.

**Architecture:** Modular monolith in Next.js 16 (App Router). Business logic lives in `modules/` with clear boundaries. Routes in `app/` are thin wrappers. Prisma ORM for PostgreSQL on Neon. Cloudflare R2 for file storage. Pusher for real-time. Dark mode support throughout.

**Tech Stack:** Next.js 16.2.1, React 19, Tailwind CSS v4, Framer Motion, Radix UI, Prisma, Neon PostgreSQL, Cloudflare R2, Pusher, NextAuth.js, `qrcode` library

**Next.js 16 Breaking Changes to Follow:**
- `proxy.ts` replaces `middleware.ts`
- `params`, `searchParams`, `cookies()`, `headers()` are all async (Promises)
- `'use cache'` directive with `cacheLife()` for caching
- Turbopack is default dev bundler

---

## File Structure (Phase 1)

```
app/
  layout.tsx                          → Root layout (fonts, theme provider, metadata)
  (public)/
    page.tsx                          → Landing page (hero, featured dishes, CTA)
    menu/
      page.tsx                        → Public menu (SEO, no auth required)
  (auth)/
    login/page.tsx                    → Login form (Google + email/password)
    register/page.tsx                 → Registration form
    verify/page.tsx                   → Email verification
  (customer)/
    layout.tsx                        → Customer layout (nav, auth guard)
    dashboard/page.tsx                → Customer dashboard (orders, profile summary)
    orders/
      page.tsx                        → Order history list
      [id]/page.tsx                   → Single order detail + QR code + status
    profile/page.tsx                  → Profile edit (name, phone, photo)
    checkout/page.tsx                 → Cart review + payment selection
  (admin)/
    layout.tsx                        → Admin layout (sidebar, auth+role guard)
    dashboard/page.tsx                → Admin overview (orders summary)
    orders/
      page.tsx                        → All orders with filters + status updates
      [id]/page.tsx                   → Single order detail + payment verify
    menu/
      page.tsx                        → Dish list + CRUD
      [id]/edit/page.tsx              → Edit dish form
      new/page.tsx                    → Add dish form
    config/page.tsx                   → Business config (hours, GCash QR, maintenance, announcement)
    scan/page.tsx                     → QR scanner for cash-on-pickup verification
  api/
    auth/[...nextauth]/route.ts       → NextAuth catch-all route
    upload/route.ts                   → R2 presigned URL generation
    pusher/auth/route.ts              → Pusher channel auth
    orders/
      route.ts                        → Create order (POST)
      [id]/
        route.ts                      → Get order (GET), update status (PATCH)
        verify/route.ts               → Verify payment (POST)

modules/
  auth/
    config.ts                         → NextAuth configuration (providers, callbacks)
    helpers.ts                        → getSession(), requireAuth(), requireAdmin()
  ordering/
    cart.ts                           → Cart logic (add, remove, update, total calc)
    orders.ts                         → Order CRUD, status transitions, QR generation
    validation.ts                     → Order validation (limits, availability, hours)
  menu/
    dishes.ts                         → Dish CRUD, availability checks
    schedule.ts                       → Menu schedule queries (today's menu, future menus)
  payment/
    gcash.ts                          → GCash QR display logic, screenshot handling
    cash-pickup.ts                    → Cash on pickup QR generation + scan verification
    verification.ts                   → Payment verification state machine
  storage/
    r2.ts                             → R2 client, presigned URL generation, delete
    upload.ts                         → Upload helpers (validate type/size, generate key)
  notifications/
    pusher.ts                         → Pusher server client, trigger events

prisma/
  schema.prisma                       → Phase 1 models
  seed.ts                             → Seed script (admin user, sample dishes, config)

components/
  ui/
    button.tsx                        → Button with variants + Framer Motion
    input.tsx                         → Input with label + error state
    card.tsx                          → Card container
    modal.tsx                         → Modal (Radix Dialog)
    badge.tsx                         → Status badge with colors
    skeleton.tsx                      → Skeleton loader with shimmer
    toast.tsx                         → Toast notification
    avatar.tsx                        → Avatar with fallback
  layouts/
    customer-nav.tsx                  → Customer navigation bar
    admin-sidebar.tsx                 → Admin sidebar navigation
    announcement-banner.tsx           → Announcement banner (from BusinessConfig)
    maintenance-page.tsx              → Maintenance mode full-page block
  menu/
    dish-card.tsx                     → Dish card (image, name, price, tags, add to cart)
    dish-grid.tsx                     → Grid of dish cards with staggered animation
    tag-badge.tsx                     → Dietary tag badge (halal, spicy, etc.)
  cart/
    cart-drawer.tsx                   → Slide-out cart drawer
    cart-item.tsx                     → Single cart item row
    cart-provider.tsx                 → Cart context provider (client state)
  orders/
    order-card.tsx                    → Order summary card
    order-status.tsx                  → Status badge with step indicator
    order-qr.tsx                      → QR code display for pickup
  payment/
    gcash-qr-display.tsx              → Shows GCash QR + upload form
    cash-pickup-select.tsx            → Cash on pickup option
    screenshot-upload.tsx             → Screenshot upload component
  admin/
    order-table.tsx                   → Admin order table with actions
    dish-form.tsx                     → Dish create/edit form
    config-form.tsx                   → Business config form
    qr-scanner.tsx                    → Camera QR scanner component
    payment-verify.tsx                → Payment verification panel
  theme/
    theme-provider.tsx                → Dark mode context provider
    theme-toggle.tsx                  → Dark mode toggle button

lib/
  prisma.ts                           → Prisma client singleton
  utils.ts                            → cn() helper, formatCurrency(), formatDate()
  constants.ts                        → Order statuses, payment methods, enums

proxy.ts                              → Auth + maintenance mode + admin role checks
```

---

## Task 1: Project Setup & Dependencies

**Files:**
- Modify: `package.json`
- Create: `.env.example`, `.env.local`
- Create: `lib/prisma.ts`
- Create: `lib/utils.ts`
- Create: `lib/constants.ts`

- [ ] **Step 1: Install core dependencies**

```bash
npm install @prisma/client @auth/prisma-adapter next-auth@5 pusher pusher-js @aws-sdk/client-s3 @aws-sdk/s3-request-presigner qrcode framer-motion @radix-ui/react-dialog @radix-ui/react-dropdown-menu @radix-ui/react-toast @radix-ui/react-avatar @radix-ui/react-switch clsx tailwind-merge react-hot-toast
```

- [ ] **Step 2: Install dev dependencies**

```bash
npm install -D prisma @types/qrcode vitest @testing-library/react @testing-library/jest-dom jsdom @vitejs/plugin-react
```

- [ ] **Step 3: Create environment variable template**

Create `.env.example`:
```env
# Database (Neon)
DATABASE_URL="postgresql://user:pass@host/dbname?sslmode=require"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="generate-with-openssl-rand-base64-32"

# Google OAuth
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""

# Cloudflare R2
R2_ACCOUNT_ID=""
R2_ACCESS_KEY_ID=""
R2_SECRET_ACCESS_KEY=""
R2_BUCKET_NAME="roastertan"
R2_PUBLIC_URL=""

# Pusher
PUSHER_APP_ID=""
PUSHER_KEY=""
PUSHER_SECRET=""
PUSHER_CLUSTER=""
NEXT_PUBLIC_PUSHER_KEY=""
NEXT_PUBLIC_PUSHER_CLUSTER=""
```

- [ ] **Step 4: Create Prisma client singleton**

Create `lib/prisma.ts`:
```ts
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
```

- [ ] **Step 5: Create utility helpers**

Create `lib/utils.ts`:
```ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
}

export function generateOrderNumber(): string {
  const date = new Date();
  const datePart = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;
  const randPart = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `RC-${datePart}-${randPart}`;
}
```

- [ ] **Step 6: Create constants**

Create `lib/constants.ts`:
```ts
export const ORDER_STATUS = {
  PENDING: "PENDING",
  PREPARING: "PREPARING",
  READY: "READY",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
} as const;

export type OrderStatus = (typeof ORDER_STATUS)[keyof typeof ORDER_STATUS];

export const PAYMENT_METHOD = {
  GCASH: "GCASH",
  CASH_ON_PICKUP: "CASH_ON_PICKUP",
} as const;

export type PaymentMethod =
  (typeof PAYMENT_METHOD)[keyof typeof PAYMENT_METHOD];

export const PAYMENT_STATUS = {
  PENDING: "PENDING",
  VERIFIED: "VERIFIED",
  FAILED: "FAILED",
} as const;

export type PaymentStatus =
  (typeof PAYMENT_STATUS)[keyof typeof PAYMENT_STATUS];

export const REFUND_STATUS = {
  NONE: "NONE",
  REQUESTED: "REQUESTED",
  APPROVED: "APPROVED",
  DENIED: "DENIED",
} as const;

export type RefundStatus = (typeof REFUND_STATUS)[keyof typeof REFUND_STATUS];

export const USER_ROLE = {
  CUSTOMER: "CUSTOMER",
  ADMIN: "ADMIN",
} as const;

export type UserRole = (typeof USER_ROLE)[keyof typeof USER_ROLE];

export const AUTH_TYPE = {
  GOOGLE: "GOOGLE",
  EMAIL: "EMAIL",
} as const;

export type AuthType = (typeof AUTH_TYPE)[keyof typeof AUTH_TYPE];

export const COMMENT_STATUS = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
} as const;

export const DIETARY_TAGS = [
  "halal",
  "spicy",
  "vegetarian",
  "vegan",
  "contains-nuts",
  "contains-dairy",
  "gluten-free",
] as const;

export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
```

- [ ] **Step 7: Create Vitest config**

Create `vitest.config.ts`:
```ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});
```

Create `tests/setup.ts`:
```ts
import "@testing-library/jest-dom/vitest";
```

- [ ] **Step 8: Add test script to package.json**

Add to `package.json` scripts:
```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

- [ ] **Step 9: Commit**

```bash
git add package.json package-lock.json .env.example lib/ vitest.config.ts tests/setup.ts
git commit -m "feat: project setup with dependencies and utilities"
```

---

## Task 2: Database Schema & Prisma Setup

**Files:**
- Create: `prisma/schema.prisma`
- Create: `prisma/seed.ts`
- Test: `tests/modules/ordering/validation.test.ts` (verifying schema types work)

- [ ] **Step 1: Initialize Prisma**

```bash
npx prisma init
```

This creates `prisma/schema.prisma` and updates `.env`. Replace the generated schema entirely in the next step.

- [ ] **Step 2: Write Phase 1 Prisma schema**

Write `prisma/schema.prisma`:
```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum UserRole {
  CUSTOMER
  ADMIN
}

enum AuthType {
  GOOGLE
  EMAIL
}

enum OrderStatus {
  PENDING
  PREPARING
  READY
  COMPLETED
  CANCELLED
}

enum PaymentMethod {
  GCASH
  CASH_ON_PICKUP
}

enum PaymentStatus {
  PENDING
  VERIFIED
  FAILED
}

enum RefundStatus {
  NONE
  REQUESTED
  APPROVED
  DENIED
}

model User {
  id            String    @id @default(cuid())
  name          String
  email         String    @unique
  phone         String?
  passwordHash  String?
  avatarUrl     String?
  authType      AuthType
  emailVerified Boolean   @default(false)
  role          UserRole  @default(CUSTOMER)
  referralCode  String    @unique @default(cuid())
  referredBy    String?
  darkMode      Boolean   @default(false)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  orders        Order[]
  accounts      Account[]
  sessions      Session[]
}

// NextAuth.js required models
model Account {
  id                String  @id @default(cuid())
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String?
  access_token      String?
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String?
  session_state     String?

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([provider, providerAccountId])
}

model Session {
  id           String   @id @default(cuid())
  sessionToken String   @unique
  userId       String
  expires      DateTime

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model VerificationToken {
  identifier String
  token      String   @unique
  expires    DateTime

  @@unique([identifier, token])
}

model Dish {
  id          String   @id @default(cuid())
  name        String
  description String
  imageUrl    String
  price       Decimal  @db.Decimal(10, 2)
  costPrice   Decimal  @db.Decimal(10, 2)
  ingredients String
  tags        String[]
  orderLimit  Int?
  available   Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  orderItems    OrderItem[]
  menuSchedules MenuSchedule[]
}

model Order {
  id                 String        @id @default(cuid())
  userId             String
  orderNumber        String        @unique
  qrCode             String        @unique
  totalPrice         Decimal       @db.Decimal(10, 2)
  discountApplied    Decimal?      @db.Decimal(10, 2)
  status             OrderStatus   @default(PENDING)
  paymentMethod      PaymentMethod
  paymentStatus      PaymentStatus @default(PENDING)
  screenshotUrl      String?
  pickupTime         DateTime
  isAdvanceOrder     Boolean       @default(false)
  cancellationReason String?
  refundStatus       RefundStatus  @default(NONE)
  createdAt          DateTime      @default(now())
  updatedAt          DateTime      @updatedAt

  user       User        @relation(fields: [userId], references: [id])
  orderItems OrderItem[]
}

model OrderItem {
  id        String  @id @default(cuid())
  orderId   String
  dishId    String
  quantity  Int
  unitPrice Decimal @db.Decimal(10, 2)

  order Order @relation(fields: [orderId], references: [id], onDelete: Cascade)
  dish  Dish  @relation(fields: [dishId], references: [id])
}

model MenuSchedule {
  id         String   @id @default(cuid())
  dishId     String
  date       DateTime @db.Date
  published  Boolean  @default(false)
  orderLimit Int?
  orderCount Int      @default(0)

  dish Dish @relation(fields: [dishId], references: [id], onDelete: Cascade)

  @@unique([dishId, date])
}

model BusinessConfig {
  id                 String   @id @default(cuid())
  businessName       String
  openDays           String[]
  openTime           String   @default("08:00")
  closeTime          String   @default("18:00")
  gcashQrUrl         String?
  gcashNumber        String?
  maintenanceMode    Boolean  @default(false)
  announcementText   String?
  announcementActive Boolean  @default(false)
}
```

- [ ] **Step 3: Write seed script**

Write `prisma/seed.ts`:
```ts
import { PrismaClient, UserRole, AuthType } from "@prisma/client";
import { createHash } from "crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  return createHash("sha256").update(password).digest("hex");
}

async function main() {
  // Create admin user
  const admin = await prisma.user.upsert({
    where: { email: "admin@roastertan.com" },
    update: {},
    create: {
      name: "Admin",
      email: "admin@roastertan.com",
      passwordHash: hashPassword("admin123"),
      authType: AuthType.EMAIL,
      emailVerified: true,
      role: UserRole.ADMIN,
    },
  });

  // Create sample dishes
  const dishes = await Promise.all([
    prisma.dish.create({
      data: {
        name: "Chicken Adobo Bowl",
        description:
          "Classic Filipino chicken adobo braised in soy sauce and vinegar, served over garlic rice with a soft-boiled egg.",
        imageUrl: "/placeholder-dish.jpg",
        price: 85,
        costPrice: 35,
        ingredients: "Chicken, soy sauce, vinegar, garlic, bay leaves, rice, egg",
        tags: ["contains-dairy"],
        available: true,
      },
    }),
    prisma.dish.create({
      data: {
        name: "Sinigang na Baboy Bowl",
        description:
          "Sour pork soup with tamarind broth, kangkong, radish, and string beans. Served with steamed rice and soft-boiled egg.",
        imageUrl: "/placeholder-dish.jpg",
        price: 95,
        costPrice: 42,
        ingredients: "Pork, tamarind, kangkong, radish, string beans, rice, egg",
        tags: ["spicy"],
        available: true,
      },
    }),
    prisma.dish.create({
      data: {
        name: "Kare-Kare Bowl",
        description:
          "Rich peanut-based oxtail stew with eggplant, string beans, and banana blossom. Served with bagoong, rice, and soft-boiled egg.",
        imageUrl: "/placeholder-dish.jpg",
        price: 110,
        costPrice: 55,
        ingredients:
          "Oxtail, peanut sauce, eggplant, string beans, banana blossom, bagoong, rice, egg",
        tags: ["contains-nuts"],
        available: true,
        orderLimit: 20,
      },
    }),
  ]);

  // Create today's menu schedule
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (const dish of dishes) {
    await prisma.menuSchedule.upsert({
      where: { dishId_date: { dishId: dish.id, date: today } },
      update: {},
      create: {
        dishId: dish.id,
        date: today,
        published: true,
        orderLimit: dish.orderLimit,
      },
    });
  }

  // Create business config
  await prisma.businessConfig.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      businessName: "Roaster Tan",
      openDays: ["MON", "TUE", "WED", "THU", "FRI", "SAT"],
      openTime: "08:00",
      closeTime: "18:00",
      maintenanceMode: false,
      announcementActive: false,
    },
  });

  console.log("Seed complete:", { admin: admin.email, dishes: dishes.length });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
```

- [ ] **Step 4: Add seed command to package.json**

Add to `package.json`:
```json
{
  "prisma": {
    "seed": "npx tsx prisma/seed.ts"
  }
}
```

Also install tsx:
```bash
npm install -D tsx
```

- [ ] **Step 5: Run initial migration**

```bash
npx prisma migrate dev --name init
```

Expected: Migration creates all tables. Prisma Client generated.

- [ ] **Step 6: Run seed**

```bash
npx prisma db seed
```

Expected: `Seed complete: { admin: "admin@roastertan.com", dishes: 3 }`

- [ ] **Step 7: Commit**

```bash
git add prisma/ package.json package-lock.json
git commit -m "feat: database schema with Phase 1 models and seed data"
```

---

## Task 3: Auth Module (NextAuth.js)

**Files:**
- Create: `modules/auth/config.ts`
- Create: `modules/auth/helpers.ts`
- Create: `app/api/auth/[...nextauth]/route.ts`
- Create: `proxy.ts`
- Test: `tests/modules/auth/helpers.test.ts`

- [ ] **Step 1: Write auth helper tests**

Create `tests/modules/auth/helpers.test.ts`:
```ts
import { describe, it, expect, vi } from "vitest";
import { isAdmin, canAccessCustomerRoutes } from "@/modules/auth/helpers";

describe("auth helpers", () => {
  it("isAdmin returns true for ADMIN role", () => {
    expect(isAdmin({ role: "ADMIN" } as any)).toBe(true);
  });

  it("isAdmin returns false for CUSTOMER role", () => {
    expect(isAdmin({ role: "CUSTOMER" } as any)).toBe(false);
  });

  it("isAdmin returns false for null session", () => {
    expect(isAdmin(null)).toBe(false);
  });

  it("canAccessCustomerRoutes returns true for authenticated user", () => {
    expect(
      canAccessCustomerRoutes({ user: { id: "1" } } as any),
    ).toBe(true);
  });

  it("canAccessCustomerRoutes returns false for null", () => {
    expect(canAccessCustomerRoutes(null)).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/modules/auth/helpers.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Write NextAuth config**

Create `modules/auth/config.ts`:
```ts
import { PrismaAdapter } from "@auth/prisma-adapter";
import { type NextAuthConfig } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import { createHash } from "crypto";

function hashPassword(password: string): string {
  return createHash("sha256").update(password).digest("hex");
}

export const authConfig: NextAuthConfig = {
  adapter: PrismaAdapter(prisma),
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await prisma.user.findUnique({
          where: { email: credentials.email as string },
        });

        if (!user || !user.passwordHash) return null;

        const hash = hashPassword(credentials.password as string);
        if (hash !== user.passwordHash) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        };
      },
    }),
  ],
  session: { strategy: "jwt" },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const dbUser = await prisma.user.findUnique({
          where: { email: user.email! },
        });
        token.role = dbUser?.role ?? "CUSTOMER";
        token.userId = dbUser?.id ?? user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.role = token.role as string;
        session.user.id = token.userId as string;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
    newUser: "/register",
  },
};
```

- [ ] **Step 4: Write auth helpers**

Create `modules/auth/helpers.ts`:
```ts
import { getServerSession } from "next-auth";
import { authConfig } from "./config";
import { redirect } from "next/navigation";

type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: string;
};

type Session = {
  user: SessionUser;
} | null;

export function isAdmin(session: Session | { role: string } | null): boolean {
  if (!session) return false;
  if ("role" in session) return session.role === "ADMIN";
  return session.user?.role === "ADMIN";
}

export function canAccessCustomerRoutes(session: Session | null): boolean {
  if (!session) return false;
  return !!session.user?.id;
}

export async function getSession(): Promise<Session> {
  return getServerSession(authConfig) as Promise<Session>;
}

export async function requireAuth(): Promise<SessionUser> {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  return session.user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireAuth();
  if (user.role !== "ADMIN") redirect("/");
  return user;
}
```

- [ ] **Step 5: Run test to verify it passes**

```bash
npx vitest run tests/modules/auth/helpers.test.ts
```

Expected: PASS — all 5 tests pass.

- [ ] **Step 6: Create NextAuth route handler**

Create `app/api/auth/[...nextauth]/route.ts`:
```ts
import NextAuth from "next-auth";
import { authConfig } from "@/modules/auth/config";

const handler = NextAuth(authConfig);

export { handler as GET, handler as POST };
```

- [ ] **Step 7: Create proxy.ts (replaces middleware.ts in Next.js 16)**

Create `proxy.ts`:
```ts
import { type NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check maintenance mode via cookie (set by admin config)
  const maintenanceMode = request.cookies.get("maintenance_mode")?.value;
  if (
    maintenanceMode === "true" &&
    !pathname.startsWith("/admin") &&
    !pathname.startsWith("/api/auth") &&
    pathname !== "/maintenance"
  ) {
    return NextResponse.rewrite(new URL("/maintenance", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
```

- [ ] **Step 8: Create NextAuth type augmentation**

Create `types/next-auth.d.ts`:
```ts
import "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      role: string;
    };
  }

  interface User {
    role?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: string;
    userId?: string;
  }
}
```

- [ ] **Step 9: Commit**

```bash
git add modules/auth/ app/api/auth/ proxy.ts types/ tests/modules/auth/
git commit -m "feat: auth module with NextAuth.js, Google OAuth, and credentials"
```

---

## Task 4: Storage Module (Cloudflare R2)

**Files:**
- Create: `modules/storage/r2.ts`
- Create: `modules/storage/upload.ts`
- Create: `app/api/upload/route.ts`
- Test: `tests/modules/storage/upload.test.ts`

- [ ] **Step 1: Write upload validation tests**

Create `tests/modules/storage/upload.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { validateFile, generateStorageKey } from "@/modules/storage/upload";

describe("upload validation", () => {
  it("rejects files over 5MB", () => {
    const result = validateFile({ size: 6 * 1024 * 1024, type: "image/jpeg" });
    expect(result.valid).toBe(false);
    expect(result.error).toContain("5MB");
  });

  it("accepts files under 5MB with valid type", () => {
    const result = validateFile({ size: 1024 * 1024, type: "image/jpeg" });
    expect(result.valid).toBe(true);
  });

  it("rejects invalid file types", () => {
    const result = validateFile({ size: 1024, type: "application/pdf" });
    expect(result.valid).toBe(false);
    expect(result.error).toContain("type");
  });

  it("accepts webp images", () => {
    const result = validateFile({ size: 1024, type: "image/webp" });
    expect(result.valid).toBe(true);
  });
});

describe("generateStorageKey", () => {
  it("generates key with folder prefix", () => {
    const key = generateStorageKey("dishes", "photo.jpg");
    expect(key).toMatch(/^dishes\/.*\.jpg$/);
  });

  it("generates unique keys for same filename", () => {
    const key1 = generateStorageKey("dishes", "photo.jpg");
    const key2 = generateStorageKey("dishes", "photo.jpg");
    expect(key1).not.toBe(key2);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/modules/storage/upload.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Write upload helpers**

Create `modules/storage/upload.ts`:
```ts
import { MAX_FILE_SIZE, ALLOWED_IMAGE_TYPES } from "@/lib/constants";

type FileInfo = {
  size: number;
  type: string;
};

type ValidationResult =
  | { valid: true }
  | { valid: false; error: string };

export function validateFile(file: FileInfo): ValidationResult {
  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: "File size must be under 5MB" };
  }

  if (!ALLOWED_IMAGE_TYPES.includes(file.type as any)) {
    return {
      valid: false,
      error: `Invalid file type. Allowed: ${ALLOWED_IMAGE_TYPES.join(", ")}`,
    };
  }

  return { valid: true };
}

export function generateStorageKey(folder: string, filename: string): string {
  const ext = filename.split(".").pop() ?? "jpg";
  const uniqueId = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
  return `${folder}/${uniqueId}.${ext}`;
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/modules/storage/upload.test.ts
```

Expected: PASS — all 5 tests pass.

- [ ] **Step 5: Write R2 client**

Create `modules/storage/r2.ts`:
```ts
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const r2 = new S3Client({
  region: "auto",
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

const BUCKET = process.env.R2_BUCKET_NAME!;

export async function getPresignedUploadUrl(
  key: string,
  contentType: string,
): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    ContentType: contentType,
  });
  return getSignedUrl(r2, command, { expiresIn: 300 });
}

export async function deleteFile(key: string): Promise<void> {
  const command = new DeleteObjectCommand({
    Bucket: BUCKET,
    Key: key,
  });
  await r2.send(command);
}

export function getPublicUrl(key: string): string {
  return `${process.env.R2_PUBLIC_URL}/${key}`;
}
```

- [ ] **Step 6: Write upload API route**

Create `app/api/upload/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { validateFile, generateStorageKey } from "@/modules/storage/upload";
import {
  getPresignedUploadUrl,
  getPublicUrl,
} from "@/modules/storage/r2";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { filename, contentType, size, folder } = body;

  if (!filename || !contentType || !size || !folder) {
    return NextResponse.json(
      { error: "Missing required fields: filename, contentType, size, folder" },
      { status: 400 },
    );
  }

  const allowedFolders = [
    "dishes",
    "profiles",
    "payments",
    "reviews",
  ];
  if (!allowedFolders.includes(folder)) {
    return NextResponse.json({ error: "Invalid folder" }, { status: 400 });
  }

  const validation = validateFile({ size, type: contentType });
  if (!validation.valid) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const key = generateStorageKey(folder, filename);
  const uploadUrl = await getPresignedUploadUrl(key, contentType);
  const publicUrl = getPublicUrl(key);

  return NextResponse.json({ uploadUrl, publicUrl, key });
}
```

- [ ] **Step 7: Commit**

```bash
git add modules/storage/ app/api/upload/ tests/modules/storage/
git commit -m "feat: R2 storage module with presigned uploads and validation"
```

---

## Task 5: Theme & UI Foundation

**Files:**
- Modify: `app/globals.css`
- Modify: `app/layout.tsx`
- Create: `components/theme/theme-provider.tsx`
- Create: `components/theme/theme-toggle.tsx`
- Create: `components/ui/button.tsx`
- Create: `components/ui/input.tsx`
- Create: `components/ui/card.tsx`
- Create: `components/ui/badge.tsx`
- Create: `components/ui/skeleton.tsx`
- Create: `components/ui/modal.tsx`
- Create: `components/ui/avatar.tsx`
- Create: `components/ui/toast.tsx`

- [ ] **Step 1: Update globals.css with Filipino Street Food theme**

Replace `app/globals.css`:
```css
@import "tailwindcss";

:root {
  --color-primary: #FF6B35;
  --color-primary-dark: #E55A2B;
  --color-secondary: #FFD166;
  --color-accent: #06D6A0;
  --color-info: #118AB2;
  --color-dark-base: #073B4C;

  --background: #FFFAF5;
  --foreground: #073B4C;
  --surface: #FFFFFF;
  --surface-hover: #FFF3EB;
  --border: #FFE0CC;
  --muted: #8B9DAF;
  --error: #EF4444;
  --success: #06D6A0;
}

.dark {
  --background: #051520;
  --foreground: #E0E0E0;
  --surface: #0A2030;
  --surface-hover: #0D3040;
  --border: #0D3A50;
  --muted: #6B8299;
  --error: #F87171;
  --success: #06D6A0;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-surface: var(--surface);
  --color-surface-hover: var(--surface-hover);
  --color-border: var(--border);
  --color-muted: var(--muted);
  --color-error: var(--error);
  --color-success: var(--success);
  --color-primary: var(--color-primary);
  --color-secondary: var(--color-secondary);
  --color-accent: var(--color-accent);
  --color-info: var(--color-info);
  --color-dark-base: var(--color-dark-base);
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
  --font-heading: var(--font-poppins);
}

body {
  background: var(--background);
  color: var(--foreground);
}
```

- [ ] **Step 2: Create theme provider**

Create `components/theme/theme-provider.tsx`:
```tsx
"use client";

import { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark";

type ThemeContextType = {
  theme: Theme;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextType>({
  theme: "light",
  toggleTheme: () => {},
});

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const stored = localStorage.getItem("theme") as Theme | null;
    if (stored) {
      setTheme(stored);
      document.documentElement.classList.toggle("dark", stored === "dark");
    } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      setTheme("dark");
      document.documentElement.classList.add("dark");
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    localStorage.setItem("theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
```

- [ ] **Step 3: Create theme toggle**

Create `components/theme/theme-toggle.tsx`:
```tsx
"use client";

import { useTheme } from "./theme-provider";
import { motion } from "framer-motion";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="relative h-8 w-14 rounded-full bg-surface border border-border p-1 transition-colors"
      aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
    >
      <motion.div
        className="h-6 w-6 rounded-full bg-primary flex items-center justify-center text-white text-xs"
        animate={{ x: theme === "dark" ? 22 : 0 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
      >
        {theme === "light" ? "☀" : "🌙"}
      </motion.div>
    </button>
  );
}
```

- [ ] **Step 4: Create Button component**

Create `components/ui/button.tsx`:
```tsx
"use client";

import { forwardRef } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

type ButtonProps = HTMLMotionProps<"button"> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
};

const variantStyles: Record<Variant, string> = {
  primary:
    "bg-primary text-white hover:bg-primary-dark shadow-md hover:shadow-lg",
  secondary:
    "bg-secondary text-dark-base hover:brightness-95 shadow-md",
  outline:
    "border-2 border-primary text-primary hover:bg-primary hover:text-white",
  ghost: "text-foreground hover:bg-surface-hover",
  danger: "bg-error text-white hover:brightness-90",
};

const sizeStyles: Record<Size, string> = {
  sm: "px-3 py-1.5 text-sm rounded-lg",
  md: "px-5 py-2.5 text-base rounded-xl",
  lg: "px-7 py-3.5 text-lg rounded-2xl",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant = "primary", size = "md", loading, children, ...props },
    ref,
  ) => {
    return (
      <motion.button
        ref={ref}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className={cn(
          "font-heading font-semibold inline-flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer",
          variantStyles[variant],
          sizeStyles[size],
          className,
        )}
        disabled={loading || props.disabled}
        {...props}
      >
        {loading && (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
        )}
        {children}
      </motion.button>
    );
  },
);

Button.displayName = "Button";
```

- [ ] **Step 5: Create Input component**

Create `components/ui/input.tsx`:
```tsx
import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, id, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, "-");

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-foreground"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            "w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-foreground placeholder:text-muted outline-none transition-all",
            "focus:border-primary focus:ring-2 focus:ring-primary/20",
            error && "border-error focus:border-error focus:ring-error/20",
            className,
          )}
          {...props}
        />
        {error && <p className="text-sm text-error">{error}</p>}
      </div>
    );
  },
);

Input.displayName = "Input";
```

- [ ] **Step 6: Create Card, Badge, Skeleton, Avatar components**

Create `components/ui/card.tsx`:
```tsx
import { cn } from "@/lib/utils";

type CardProps = {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
};

export function Card({ children, className, hover = false }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-surface p-4 shadow-sm",
        hover && "transition-all hover:shadow-md hover:border-primary/30",
        className,
      )}
    >
      {children}
    </div>
  );
}
```

Create `components/ui/badge.tsx`:
```tsx
import { cn } from "@/lib/utils";

type Variant =
  | "default"
  | "primary"
  | "success"
  | "warning"
  | "danger"
  | "info";

const variantStyles: Record<Variant, string> = {
  default: "bg-muted/20 text-muted",
  primary: "bg-primary/15 text-primary",
  success: "bg-accent/15 text-accent",
  warning: "bg-secondary/30 text-dark-base dark:text-secondary",
  danger: "bg-error/15 text-error",
  info: "bg-info/15 text-info",
};

type BadgeProps = {
  children: React.ReactNode;
  variant?: Variant;
  className?: string;
};

export function Badge({
  children,
  variant = "default",
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        variantStyles[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
```

Create `components/ui/skeleton.tsx`:
```tsx
import { cn } from "@/lib/utils";

type SkeletonProps = {
  className?: string;
};

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-xl bg-border/50",
        className,
      )}
    />
  );
}
```

Create `components/ui/avatar.tsx`:
```tsx
import Image from "next/image";
import { cn } from "@/lib/utils";

type AvatarProps = {
  src?: string | null;
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizeMap = { sm: 32, md: 40, lg: 64 };
const textSize = { sm: "text-xs", md: "text-sm", lg: "text-xl" };

export function Avatar({ src, name, size = "md", className }: AvatarProps) {
  const px = sizeMap[size];
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  if (src) {
    return (
      <Image
        src={src}
        alt={name}
        width={px}
        height={px}
        className={cn("rounded-full object-cover", className)}
      />
    );
  }

  return (
    <div
      className={cn(
        "rounded-full bg-primary text-white flex items-center justify-center font-heading font-bold",
        textSize[size],
        className,
      )}
      style={{ width: px, height: px }}
    >
      {initials}
    </div>
  );
}
```

- [ ] **Step 7: Create Modal component**

Create `components/ui/modal.tsx`:
```tsx
"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  className?: string;
};

export function Modal({ open, onClose, title, children, className }: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild>
              <motion.div
                className="fixed inset-0 bg-black/50 z-50"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
            </Dialog.Overlay>
            <Dialog.Content asChild>
              <motion.div
                className={cn(
                  "fixed top-1/2 left-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-surface border border-border p-6 shadow-xl",
                  className,
                )}
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
              >
                <Dialog.Title className="text-lg font-heading font-bold text-foreground">
                  {title}
                </Dialog.Title>
                <div className="mt-4">{children}</div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
```

- [ ] **Step 8: Update root layout**

Replace `app/layout.tsx`:
```tsx
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Poppins } from "next/font/google";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { Toaster } from "react-hot-toast";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: {
    default: "Roaster Tan — Cloud Canteen",
    template: "%s | Roaster Tan",
  },
  description:
    "Fresh Filipino meals delivered daily. Order your favorite bowls with rice and soft-boiled egg. Pickup Monday–Saturday.",
  keywords: ["Filipino food", "cloud canteen", "meal ordering", "pickup"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${poppins.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <ThemeProvider>
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                borderRadius: "16px",
                background: "var(--surface)",
                color: "var(--foreground)",
                border: "1px solid var(--border)",
              },
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
```

- [ ] **Step 9: Verify dev server starts**

```bash
npm run dev
```

Expected: Dev server starts on http://localhost:3000 with no errors.

- [ ] **Step 10: Commit**

```bash
git add app/globals.css app/layout.tsx components/ lib/
git commit -m "feat: Filipino Street Food theme with UI primitives and dark mode"
```

---

## Task 6: Business Config, Maintenance Mode & Announcement Banner

**Files:**
- Create: `modules/menu/config.ts`
- Create: `components/layouts/announcement-banner.tsx`
- Create: `components/layouts/maintenance-page.tsx`
- Test: `tests/modules/menu/config.test.ts`

- [ ] **Step 1: Write business config test**

Create `tests/modules/menu/config.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { isBusinessOpen, getDayAbbreviation } from "@/modules/menu/config";

describe("business config helpers", () => {
  it("getDayAbbreviation returns correct abbreviation", () => {
    // Sunday = 0, Monday = 1, etc.
    expect(getDayAbbreviation(1)).toBe("MON");
    expect(getDayAbbreviation(6)).toBe("SAT");
    expect(getDayAbbreviation(0)).toBe("SUN");
  });

  it("isBusinessOpen returns true during open hours on open days", () => {
    const config = {
      openDays: ["MON", "TUE", "WED", "THU", "FRI", "SAT"],
      openTime: "08:00",
      closeTime: "18:00",
      maintenanceMode: false,
    };
    // Monday at 10:00
    const date = new Date("2026-03-23T10:00:00");
    expect(isBusinessOpen(config, date)).toBe(true);
  });

  it("isBusinessOpen returns false on Sunday", () => {
    const config = {
      openDays: ["MON", "TUE", "WED", "THU", "FRI", "SAT"],
      openTime: "08:00",
      closeTime: "18:00",
      maintenanceMode: false,
    };
    // Sunday at 10:00
    const date = new Date("2026-03-22T10:00:00");
    expect(isBusinessOpen(config, date)).toBe(false);
  });

  it("isBusinessOpen returns false during maintenance", () => {
    const config = {
      openDays: ["MON"],
      openTime: "08:00",
      closeTime: "18:00",
      maintenanceMode: true,
    };
    const date = new Date("2026-03-23T10:00:00");
    expect(isBusinessOpen(config, date)).toBe(false);
  });

  it("isBusinessOpen returns false before open time", () => {
    const config = {
      openDays: ["MON"],
      openTime: "08:00",
      closeTime: "18:00",
      maintenanceMode: false,
    };
    const date = new Date("2026-03-23T07:30:00");
    expect(isBusinessOpen(config, date)).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/modules/menu/config.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Write business config module**

Create `modules/menu/config.ts`:
```ts
import { prisma } from "@/lib/prisma";

const DAY_NAMES = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;

type BusinessConfigLike = {
  openDays: string[];
  openTime: string;
  closeTime: string;
  maintenanceMode: boolean;
};

export function getDayAbbreviation(dayIndex: number): string {
  return DAY_NAMES[dayIndex];
}

export function isBusinessOpen(
  config: BusinessConfigLike,
  now: Date = new Date(),
): boolean {
  if (config.maintenanceMode) return false;

  const day = getDayAbbreviation(now.getDay());
  if (!config.openDays.includes(day)) return false;

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const [openH, openM] = config.openTime.split(":").map(Number);
  const [closeH, closeM] = config.closeTime.split(":").map(Number);
  const openMinutes = openH * 60 + openM;
  const closeMinutes = closeH * 60 + closeM;

  return currentMinutes >= openMinutes && currentMinutes < closeMinutes;
}

export async function getBusinessConfig() {
  const config = await prisma.businessConfig.findFirst();
  if (!config) throw new Error("BusinessConfig not found. Run seed.");
  return config;
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/modules/menu/config.test.ts
```

Expected: PASS — all 5 tests pass.

- [ ] **Step 5: Create announcement banner**

Create `components/layouts/announcement-banner.tsx`:
```tsx
"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";

type AnnouncementBannerProps = {
  text: string;
  active: boolean;
};

export function AnnouncementBanner({ text, active }: AnnouncementBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  if (!active || dismissed || !text) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: "auto", opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        className="bg-gradient-to-r from-primary to-secondary text-dark-base text-center py-2 px-4 text-sm font-semibold relative"
      >
        {text}
        <button
          onClick={() => setDismissed(true)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-base/60 hover:text-dark-base"
          aria-label="Dismiss announcement"
        >
          ✕
        </button>
      </motion.div>
    </AnimatePresence>
  );
}
```

- [ ] **Step 6: Create maintenance page**

Create `components/layouts/maintenance-page.tsx`:
```tsx
import { motion } from "framer-motion";

export function MaintenancePage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-8">
      <div className="text-center max-w-md">
        <div className="text-6xl mb-6">🔧</div>
        <h1 className="text-3xl font-heading font-bold text-foreground mb-4">
          We&apos;re updating things!
        </h1>
        <p className="text-muted text-lg">
          Roaster Tan is temporarily unavailable while we make improvements.
          We&apos;ll be back shortly!
        </p>
      </div>
    </div>
  );
}
```

Create `app/maintenance/page.tsx`:
```tsx
import { MaintenancePage } from "@/components/layouts/maintenance-page";

export default function Maintenance() {
  return <MaintenancePage />;
}
```

- [ ] **Step 7: Commit**

```bash
git add modules/menu/config.ts components/layouts/ app/maintenance/ tests/modules/menu/
git commit -m "feat: business config, maintenance mode, and announcement banner"
```

---

## Task 7: Pusher & Real-Time Module

**Files:**
- Create: `modules/notifications/pusher.ts`
- Create: `modules/notifications/use-pusher.ts`
- Create: `app/api/pusher/auth/route.ts`

- [ ] **Step 1: Write Pusher server module**

Create `modules/notifications/pusher.ts`:
```ts
import Pusher from "pusher";

let pusherInstance: Pusher | null = null;

export function getPusher(): Pusher {
  if (!pusherInstance) {
    pusherInstance = new Pusher({
      appId: process.env.PUSHER_APP_ID!,
      key: process.env.PUSHER_KEY!,
      secret: process.env.PUSHER_SECRET!,
      cluster: process.env.PUSHER_CLUSTER!,
      useTLS: true,
    });
  }
  return pusherInstance;
}

export async function triggerOrderUpdate(
  orderId: string,
  status: string,
): Promise<void> {
  const pusher = getPusher();
  await pusher.trigger(`order-${orderId}`, "status-update", { status });
  await pusher.trigger("admin-orders", "order-updated", { orderId, status });
}

export async function triggerNewOrder(orderData: {
  id: string;
  orderNumber: string;
  totalPrice: number;
}): Promise<void> {
  const pusher = getPusher();
  await pusher.trigger("admin-orders", "new-order", orderData);
}
```

- [ ] **Step 2: Write Pusher client hook**

Create `modules/notifications/use-pusher.ts`:
```ts
"use client";

import { useEffect, useRef } from "react";
import PusherClient from "pusher-js";

let pusherClient: PusherClient | null = null;

function getPusherClient(): PusherClient {
  if (!pusherClient) {
    pusherClient = new PusherClient(
      process.env.NEXT_PUBLIC_PUSHER_KEY!,
      {
        cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
      },
    );
  }
  return pusherClient;
}

export function usePusherChannel(
  channelName: string,
  eventName: string,
  callback: (data: any) => void,
) {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    const client = getPusherClient();
    const channel = client.subscribe(channelName);

    channel.bind(eventName, (data: any) => {
      callbackRef.current(data);
    });

    return () => {
      channel.unbind(eventName);
      client.unsubscribe(channelName);
    };
  }, [channelName, eventName]);
}
```

- [ ] **Step 3: Write Pusher auth route**

Create `app/api/pusher/auth/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { getPusher } from "@/modules/notifications/pusher";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.formData();
  const socketId = body.get("socket_id") as string;
  const channel = body.get("channel_name") as string;

  const pusher = getPusher();
  const auth = pusher.authorizeChannel(socketId, channel);

  return NextResponse.json(auth);
}
```

- [ ] **Step 4: Commit**

```bash
git add modules/notifications/ app/api/pusher/
git commit -m "feat: Pusher real-time module for order updates"
```

---

## Task 8: Menu Module & Public Menu Page

**Files:**
- Create: `modules/menu/dishes.ts`
- Create: `modules/menu/schedule.ts`
- Create: `components/menu/dish-card.tsx`
- Create: `components/menu/dish-grid.tsx`
- Create: `components/menu/tag-badge.tsx`
- Create: `app/(public)/page.tsx`
- Create: `app/(public)/menu/page.tsx`
- Create: `app/(public)/layout.tsx`
- Create: `components/layouts/customer-nav.tsx`
- Test: `tests/modules/menu/schedule.test.ts`

- [ ] **Step 1: Write menu schedule test**

Create `tests/modules/menu/schedule.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { isSoldOut, getRemainingCount } from "@/modules/menu/schedule";

describe("menu schedule helpers", () => {
  it("isSoldOut returns true when orderCount >= orderLimit", () => {
    expect(isSoldOut({ orderCount: 20, orderLimit: 20 })).toBe(true);
  });

  it("isSoldOut returns false when no limit set", () => {
    expect(isSoldOut({ orderCount: 100, orderLimit: null })).toBe(false);
  });

  it("isSoldOut returns false when under limit", () => {
    expect(isSoldOut({ orderCount: 5, orderLimit: 20 })).toBe(false);
  });

  it("getRemainingCount returns correct remaining", () => {
    expect(getRemainingCount({ orderCount: 15, orderLimit: 20 })).toBe(5);
  });

  it("getRemainingCount returns null when no limit", () => {
    expect(getRemainingCount({ orderCount: 15, orderLimit: null })).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/modules/menu/schedule.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Write menu module**

Create `modules/menu/schedule.ts`:
```ts
import { prisma } from "@/lib/prisma";

type ScheduleLike = {
  orderCount: number;
  orderLimit: number | null;
};

export function isSoldOut(schedule: ScheduleLike): boolean {
  if (schedule.orderLimit === null) return false;
  return schedule.orderCount >= schedule.orderLimit;
}

export function getRemainingCount(schedule: ScheduleLike): number | null {
  if (schedule.orderLimit === null) return null;
  return Math.max(0, schedule.orderLimit - schedule.orderCount);
}

export async function getTodaysMenu() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return prisma.menuSchedule.findMany({
    where: {
      date: today,
      published: true,
    },
    include: {
      dish: true,
    },
    orderBy: {
      dish: { name: "asc" },
    },
  });
}

export async function getMenuForDate(date: Date) {
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);

  return prisma.menuSchedule.findMany({
    where: {
      date: target,
      published: true,
    },
    include: {
      dish: true,
    },
  });
}
```

Create `modules/menu/dishes.ts`:
```ts
import { prisma } from "@/lib/prisma";

export async function getAllDishes() {
  return prisma.dish.findMany({
    orderBy: { createdAt: "desc" },
  });
}

export async function getDishById(id: string) {
  return prisma.dish.findUnique({
    where: { id },
  });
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
  return prisma.dish.update({ where: { id }, data });
}

export async function deleteDish(id: string) {
  return prisma.dish.delete({ where: { id } });
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/modules/menu/schedule.test.ts
```

Expected: PASS — all 5 tests pass.

- [ ] **Step 5: Create menu UI components**

Create `components/menu/tag-badge.tsx`:
```tsx
import { Badge } from "@/components/ui/badge";

const TAG_CONFIG: Record<string, { label: string; variant: "primary" | "warning" | "danger" | "success" | "info" }> = {
  halal: { label: "Halal", variant: "success" },
  spicy: { label: "🌶 Spicy", variant: "danger" },
  vegetarian: { label: "🥬 Vegetarian", variant: "success" },
  vegan: { label: "🌱 Vegan", variant: "success" },
  "contains-nuts": { label: "🥜 Nuts", variant: "warning" },
  "contains-dairy": { label: "🥛 Dairy", variant: "warning" },
  "gluten-free": { label: "GF", variant: "info" },
};

export function TagBadge({ tag }: { tag: string }) {
  const config = TAG_CONFIG[tag] ?? { label: tag, variant: "default" as const };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
```

Create `components/menu/dish-card.tsx`:
```tsx
"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TagBadge } from "./tag-badge";
import { formatCurrency } from "@/lib/utils";

type DishCardProps = {
  dish: {
    id: string;
    name: string;
    description: string;
    imageUrl: string;
    price: number;
    tags: string[];
  };
  remaining: number | null;
  soldOut: boolean;
  onAddToCart?: (dishId: string) => void;
};

export function DishCard({ dish, remaining, soldOut, onAddToCart }: DishCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      transition={{ type: "spring", damping: 20, stiffness: 300 }}
    >
      <Card hover className="overflow-hidden">
        <div className="relative h-48 -mx-4 -mt-4 mb-3">
          <Image
            src={dish.imageUrl}
            alt={dish.name}
            fill
            className="object-cover"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
          {soldOut && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <Badge variant="danger" className="text-lg px-4 py-2">
                Sold Out
              </Badge>
            </div>
          )}
          {remaining !== null && !soldOut && remaining <= 5 && (
            <div className="absolute top-2 right-2">
              <Badge variant="warning">{remaining} left</Badge>
            </div>
          )}
        </div>

        <h3 className="font-heading font-bold text-lg text-foreground">
          {dish.name}
        </h3>
        <p className="text-muted text-sm mt-1 line-clamp-2">
          {dish.description}
        </p>

        <div className="flex flex-wrap gap-1.5 mt-2">
          {dish.tags.map((tag) => (
            <TagBadge key={tag} tag={tag} />
          ))}
        </div>

        <div className="flex items-center justify-between mt-4">
          <span className="text-xl font-heading font-bold text-primary">
            {formatCurrency(dish.price)}
          </span>
          <Button
            size="sm"
            disabled={soldOut}
            onClick={() => onAddToCart?.(dish.id)}
          >
            {soldOut ? "Sold Out" : "Add to Cart"}
          </Button>
        </div>
      </Card>
    </motion.div>
  );
}
```

Create `components/menu/dish-grid.tsx`:
```tsx
"use client";

import { motion } from "framer-motion";
import { DishCard } from "./dish-card";

type MenuDish = {
  dish: {
    id: string;
    name: string;
    description: string;
    imageUrl: string;
    price: number;
    tags: string[];
  };
  remaining: number | null;
  soldOut: boolean;
};

type DishGridProps = {
  dishes: MenuDish[];
  onAddToCart?: (dishId: string) => void;
};

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

export function DishGrid({ dishes, onAddToCart }: DishGridProps) {
  if (dishes.length === 0) {
    return (
      <div className="text-center py-16 text-muted">
        <div className="text-4xl mb-4">🍽</div>
        <p className="text-lg">No dishes on the menu today.</p>
        <p className="text-sm">Check back tomorrow!</p>
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
    >
      {dishes.map((item) => (
        <DishCard
          key={item.dish.id}
          dish={item.dish}
          remaining={item.remaining}
          soldOut={item.soldOut}
          onAddToCart={onAddToCart}
        />
      ))}
    </motion.div>
  );
}
```

- [ ] **Step 6: Create customer navigation**

Create `components/layouts/customer-nav.tsx`:
```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

type CustomerNavProps = {
  user?: { name: string; avatarUrl?: string | null } | null;
  cartCount?: number;
};

export function CustomerNav({ user, cartCount = 0 }: CustomerNavProps) {
  const pathname = usePathname();

  return (
    <nav className="sticky top-0 z-40 bg-surface/80 backdrop-blur-md border-b border-border">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link
          href="/"
          className="font-heading font-extrabold text-xl bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent"
        >
          🔥 Roaster Tan
        </Link>

        <div className="flex items-center gap-4">
          <Link
            href="/menu"
            className={cn(
              "text-sm font-medium transition-colors",
              pathname === "/menu"
                ? "text-primary"
                : "text-muted hover:text-foreground",
            )}
          >
            Menu
          </Link>

          {user && (
            <>
              <Link
                href="/dashboard"
                className={cn(
                  "text-sm font-medium transition-colors",
                  pathname === "/dashboard"
                    ? "text-primary"
                    : "text-muted hover:text-foreground",
                )}
              >
                My Orders
              </Link>
              <Link href="/checkout" className="relative">
                <span className="text-xl">🛒</span>
                {cartCount > 0 && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -top-2 -right-2 bg-primary text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold"
                  >
                    {cartCount}
                  </motion.span>
                )}
              </Link>
              <Avatar
                name={user.name}
                src={user.avatarUrl}
                size="sm"
              />
            </>
          )}

          {!user && (
            <Link
              href="/login"
              className="bg-primary text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-primary-dark transition-colors"
            >
              Login
            </Link>
          )}

          <ThemeToggle />
        </div>
      </div>
    </nav>
  );
}
```

- [ ] **Step 7: Create public layout and pages**

Create `app/(public)/layout.tsx`:
```tsx
import { CustomerNav } from "@/components/layouts/customer-nav";
import { AnnouncementBanner } from "@/components/layouts/announcement-banner";
import { getBusinessConfig } from "@/modules/menu/config";
import { getSession } from "@/modules/auth/helpers";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [config, session] = await Promise.all([
    getBusinessConfig(),
    getSession(),
  ]);

  return (
    <>
      <AnnouncementBanner
        text={config.announcementText ?? ""}
        active={config.announcementActive}
      />
      <CustomerNav user={session?.user} />
      <main className="flex-1">{children}</main>
    </>
  );
}
```

Replace `app/(public)/page.tsx` (landing page):
```tsx
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getTodaysMenu } from "@/modules/menu/schedule";
import { isSoldOut, getRemainingCount } from "@/modules/menu/schedule";
import { DishGrid } from "@/components/menu/dish-grid";

export default async function LandingPage() {
  const menu = await getTodaysMenu();

  const dishes = menu.map((item) => ({
    dish: {
      id: item.dish.id,
      name: item.dish.name,
      description: item.dish.description,
      imageUrl: item.dish.imageUrl,
      price: Number(item.dish.price),
      tags: item.dish.tags,
    },
    remaining: getRemainingCount(item),
    soldOut: isSoldOut(item),
  }));

  return (
    <div>
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-dark-base via-dark-base to-primary/20 text-white py-20 px-4">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="font-heading font-extrabold text-5xl sm:text-6xl mb-6">
            <span className="bg-gradient-to-r from-secondary to-primary bg-clip-text text-transparent">
              Fresh Filipino Bowls
            </span>
            <br />
            Ready for Pickup
          </h1>
          <p className="text-xl text-white/70 max-w-2xl mx-auto mb-8">
            3–5 handcrafted dishes daily. Rice and soft-boiled egg included.
            Order online, pick up Monday–Saturday.
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/menu">
              <Button size="lg">View Today&apos;s Menu</Button>
            </Link>
            <Link href="/register">
              <Button size="lg" variant="outline">
                Sign Up — Get 20% Off
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Today's Menu Preview */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <h2 className="font-heading font-bold text-3xl text-center mb-8">
          🔥 Today&apos;s Menu
        </h2>
        <DishGrid dishes={dishes} />
      </section>
    </div>
  );
}
```

Create `app/(public)/menu/page.tsx`:
```tsx
import type { Metadata } from "next";
import { getTodaysMenu } from "@/modules/menu/schedule";
import { isSoldOut, getRemainingCount } from "@/modules/menu/schedule";
import { DishGrid } from "@/components/menu/dish-grid";
import { getBusinessConfig, isBusinessOpen } from "@/modules/menu/config";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Menu",
  description:
    "Today's fresh Filipino bowls at Roaster Tan. Order for pickup Monday–Saturday.",
};

export default async function MenuPage() {
  const [menu, config] = await Promise.all([
    getTodaysMenu(),
    getBusinessConfig(),
  ]);

  const open = isBusinessOpen(config);

  const dishes = menu.map((item) => ({
    dish: {
      id: item.dish.id,
      name: item.dish.name,
      description: item.dish.description,
      imageUrl: item.dish.imageUrl,
      price: Number(item.dish.price),
      tags: item.dish.tags,
    },
    remaining: getRemainingCount(item),
    soldOut: isSoldOut(item),
  }));

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-heading font-bold text-3xl">Today&apos;s Menu</h1>
        <Badge variant={open ? "success" : "danger"}>
          {open ? "Open Now" : "Closed"}
        </Badge>
      </div>

      {!open && (
        <div className="bg-surface border border-border rounded-2xl p-6 mb-8 text-center">
          <p className="text-muted">
            We&apos;re currently closed. Hours: {config.openTime}–
            {config.closeTime},{" "}
            {config.openDays.join(", ")}
          </p>
        </div>
      )}

      <DishGrid dishes={dishes} />
    </div>
  );
}
```

- [ ] **Step 8: Commit**

```bash
git add modules/menu/ components/menu/ components/layouts/ app/(public)/ tests/modules/menu/
git commit -m "feat: menu module, public menu page with SEO, and customer navigation"
```

---

## Task 9: Cart System

**Files:**
- Create: `modules/ordering/cart.ts`
- Create: `components/cart/cart-provider.tsx`
- Create: `components/cart/cart-drawer.tsx`
- Create: `components/cart/cart-item.tsx`
- Test: `tests/modules/ordering/cart.test.ts`

- [ ] **Step 1: Write cart logic tests**

Create `tests/modules/ordering/cart.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import {
  addToCart,
  removeFromCart,
  updateQuantity,
  calculateTotal,
  type CartItem,
} from "@/modules/ordering/cart";

const sampleItem: CartItem = {
  dishId: "dish-1",
  name: "Adobo Bowl",
  price: 85,
  quantity: 1,
  imageUrl: "/test.jpg",
};

describe("cart logic", () => {
  it("addToCart adds new item", () => {
    const cart = addToCart([], sampleItem);
    expect(cart).toHaveLength(1);
    expect(cart[0].quantity).toBe(1);
  });

  it("addToCart increments quantity for existing item", () => {
    const cart = addToCart([sampleItem], sampleItem);
    expect(cart).toHaveLength(1);
    expect(cart[0].quantity).toBe(2);
  });

  it("removeFromCart removes item by dishId", () => {
    const cart = removeFromCart([sampleItem], "dish-1");
    expect(cart).toHaveLength(0);
  });

  it("updateQuantity changes item quantity", () => {
    const cart = updateQuantity([sampleItem], "dish-1", 5);
    expect(cart[0].quantity).toBe(5);
  });

  it("updateQuantity removes item when quantity is 0", () => {
    const cart = updateQuantity([sampleItem], "dish-1", 0);
    expect(cart).toHaveLength(0);
  });

  it("calculateTotal sums all items", () => {
    const items: CartItem[] = [
      { ...sampleItem, quantity: 2, price: 85 },
      { ...sampleItem, dishId: "dish-2", quantity: 1, price: 110 },
    ];
    expect(calculateTotal(items)).toBe(280);
  });

  it("calculateTotal returns 0 for empty cart", () => {
    expect(calculateTotal([])).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/modules/ordering/cart.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Write cart logic**

Create `modules/ordering/cart.ts`:
```ts
export type CartItem = {
  dishId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
};

export function addToCart(cart: CartItem[], item: CartItem): CartItem[] {
  const existing = cart.find((i) => i.dishId === item.dishId);
  if (existing) {
    return cart.map((i) =>
      i.dishId === item.dishId
        ? { ...i, quantity: i.quantity + 1 }
        : i,
    );
  }
  return [...cart, { ...item, quantity: 1 }];
}

export function removeFromCart(cart: CartItem[], dishId: string): CartItem[] {
  return cart.filter((i) => i.dishId !== dishId);
}

export function updateQuantity(
  cart: CartItem[],
  dishId: string,
  quantity: number,
): CartItem[] {
  if (quantity <= 0) return removeFromCart(cart, dishId);
  return cart.map((i) => (i.dishId === dishId ? { ...i, quantity } : i));
}

export function calculateTotal(cart: CartItem[]): number {
  return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/modules/ordering/cart.test.ts
```

Expected: PASS — all 7 tests pass.

- [ ] **Step 5: Create cart context provider**

Create `components/cart/cart-provider.tsx`:
```tsx
"use client";

import { createContext, useContext, useState, useCallback, useEffect } from "react";
import {
  type CartItem,
  addToCart as addLogic,
  removeFromCart as removeLogic,
  updateQuantity as updateLogic,
  calculateTotal,
} from "@/modules/ordering/cart";

type CartContextType = {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (dishId: string) => void;
  updateItemQuantity: (dishId: string, quantity: number) => void;
  clearCart: () => void;
  total: number;
  count: number;
};

const CartContext = createContext<CartContextType>({
  items: [],
  addItem: () => {},
  removeItem: () => {},
  updateItemQuantity: () => {},
  clearCart: () => {},
  total: 0,
  count: 0,
});

export function useCart() {
  return useContext(CartContext);
}

const CART_KEY = "roastertan-cart";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem(CART_KEY);
    if (stored) {
      try {
        setItems(JSON.parse(stored));
      } catch {
        // ignore invalid data
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = useCallback(
    (item: CartItem) => setItems((prev) => addLogic(prev, item)),
    [],
  );
  const removeItem = useCallback(
    (dishId: string) => setItems((prev) => removeLogic(prev, dishId)),
    [],
  );
  const updateItemQuantity = useCallback(
    (dishId: string, quantity: number) =>
      setItems((prev) => updateLogic(prev, dishId, quantity)),
    [],
  );
  const clearCart = useCallback(() => setItems([]), []);

  const total = calculateTotal(items);
  const count = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{ items, addItem, removeItem, updateItemQuantity, clearCart, total, count }}
    >
      {children}
    </CartContext.Provider>
  );
}
```

- [ ] **Step 6: Create cart drawer and item components**

Create `components/cart/cart-item.tsx`:
```tsx
"use client";

import Image from "next/image";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import { type CartItem as CartItemType } from "@/modules/ordering/cart";

type CartItemProps = {
  item: CartItemType;
  onUpdateQuantity: (quantity: number) => void;
  onRemove: () => void;
};

export function CartItemRow({ item, onUpdateQuantity, onRemove }: CartItemProps) {
  return (
    <div className="flex items-center gap-3 py-3 border-b border-border last:border-0">
      <Image
        src={item.imageUrl}
        alt={item.name}
        width={56}
        height={56}
        className="rounded-xl object-cover"
      />
      <div className="flex-1 min-w-0">
        <h4 className="font-semibold text-sm truncate">{item.name}</h4>
        <p className="text-primary font-bold text-sm">
          {formatCurrency(item.price)}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onUpdateQuantity(item.quantity - 1)}
          className="w-7 h-7 rounded-full bg-surface-hover border border-border flex items-center justify-center text-sm"
        >
          −
        </button>
        <span className="w-6 text-center font-bold text-sm">
          {item.quantity}
        </span>
        <button
          onClick={() => onUpdateQuantity(item.quantity + 1)}
          className="w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center text-sm"
        >
          +
        </button>
      </div>
      <button
        onClick={onRemove}
        className="text-muted hover:text-error transition-colors text-sm"
        aria-label="Remove item"
      >
        ✕
      </button>
    </div>
  );
}
```

Create `components/cart/cart-drawer.tsx`:
```tsx
"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useCart } from "./cart-provider";
import { CartItemRow } from "./cart-item";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";

type CartDrawerProps = {
  open: boolean;
  onClose: () => void;
};

export function CartDrawer({ open, onClose }: CartDrawerProps) {
  const { items, updateItemQuantity, removeItem, total, count } = useCart();

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 bg-black/40 z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="fixed right-0 top-0 bottom-0 w-full max-w-sm bg-surface border-l border-border z-50 flex flex-col"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
          >
            <div className="p-4 border-b border-border flex items-center justify-between">
              <h2 className="font-heading font-bold text-lg">
                Cart ({count})
              </h2>
              <button onClick={onClose} className="text-muted hover:text-foreground">
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {items.length === 0 ? (
                <div className="text-center text-muted py-12">
                  <div className="text-4xl mb-3">🛒</div>
                  <p>Your cart is empty</p>
                </div>
              ) : (
                items.map((item) => (
                  <CartItemRow
                    key={item.dishId}
                    item={item}
                    onUpdateQuantity={(q) => updateItemQuantity(item.dishId, q)}
                    onRemove={() => removeItem(item.dishId)}
                  />
                ))
              )}
            </div>

            {items.length > 0 && (
              <div className="p-4 border-t border-border">
                <div className="flex items-center justify-between mb-4">
                  <span className="font-medium">Total</span>
                  <span className="font-heading font-bold text-xl text-primary">
                    {formatCurrency(total)}
                  </span>
                </div>
                <Link href="/checkout" onClick={onClose}>
                  <Button className="w-full" size="lg">
                    Checkout
                  </Button>
                </Link>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
```

- [ ] **Step 7: Commit**

```bash
git add modules/ordering/cart.ts components/cart/ tests/modules/ordering/
git commit -m "feat: cart system with localStorage persistence and drawer UI"
```

---

## Task 10: Order Creation & Payment Module

**Files:**
- Create: `modules/ordering/orders.ts`
- Create: `modules/ordering/validation.ts`
- Create: `modules/payment/verification.ts`
- Create: `modules/payment/gcash.ts`
- Create: `modules/payment/cash-pickup.ts`
- Create: `app/api/orders/route.ts`
- Create: `app/api/orders/[id]/route.ts`
- Create: `app/api/orders/[id]/verify/route.ts`
- Test: `tests/modules/ordering/validation.test.ts`
- Test: `tests/modules/payment/verification.test.ts`

- [ ] **Step 1: Write order validation tests**

Create `tests/modules/ordering/validation.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import {
  validateOrderItems,
  validatePickupTime,
} from "@/modules/ordering/validation";

describe("order validation", () => {
  it("rejects empty items array", () => {
    const result = validateOrderItems([]);
    expect(result.valid).toBe(false);
    expect(result.error).toContain("empty");
  });

  it("accepts valid items", () => {
    const result = validateOrderItems([
      { dishId: "1", quantity: 2 },
    ]);
    expect(result.valid).toBe(true);
  });

  it("rejects items with quantity <= 0", () => {
    const result = validateOrderItems([
      { dishId: "1", quantity: 0 },
    ]);
    expect(result.valid).toBe(false);
  });

  it("rejects pickup time in the past", () => {
    const past = new Date("2020-01-01T10:00:00");
    const result = validatePickupTime(past);
    expect(result.valid).toBe(false);
  });

  it("accepts future pickup time", () => {
    const future = new Date(Date.now() + 3600000);
    const result = validatePickupTime(future);
    expect(result.valid).toBe(true);
  });
});
```

- [ ] **Step 2: Write payment verification tests**

Create `tests/modules/payment/verification.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import {
  canTransitionStatus,
  getNextStatuses,
} from "@/modules/payment/verification";

describe("payment verification state machine", () => {
  it("PENDING can transition to PREPARING or CANCELLED", () => {
    const next = getNextStatuses("PENDING");
    expect(next).toContain("PREPARING");
    expect(next).toContain("CANCELLED");
    expect(next).not.toContain("COMPLETED");
  });

  it("PREPARING can transition to READY or CANCELLED", () => {
    const next = getNextStatuses("PREPARING");
    expect(next).toContain("READY");
    expect(next).toContain("CANCELLED");
  });

  it("READY can transition to COMPLETED", () => {
    const next = getNextStatuses("READY");
    expect(next).toContain("COMPLETED");
  });

  it("COMPLETED cannot transition further", () => {
    const next = getNextStatuses("COMPLETED");
    expect(next).toHaveLength(0);
  });

  it("canTransitionStatus validates valid transition", () => {
    expect(canTransitionStatus("PENDING", "PREPARING")).toBe(true);
  });

  it("canTransitionStatus rejects invalid transition", () => {
    expect(canTransitionStatus("PENDING", "COMPLETED")).toBe(false);
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**

```bash
npx vitest run tests/modules/ordering/validation.test.ts tests/modules/payment/verification.test.ts
```

Expected: FAIL — modules not found.

- [ ] **Step 4: Write order validation module**

Create `modules/ordering/validation.ts`:
```ts
type OrderItemInput = {
  dishId: string;
  quantity: number;
};

type ValidationResult = { valid: true } | { valid: false; error: string };

export function validateOrderItems(
  items: OrderItemInput[],
): ValidationResult {
  if (items.length === 0) {
    return { valid: false, error: "Cart is empty" };
  }

  for (const item of items) {
    if (item.quantity <= 0) {
      return { valid: false, error: "Item quantity must be greater than 0" };
    }
  }

  return { valid: true };
}

export function validatePickupTime(pickupTime: Date): ValidationResult {
  if (pickupTime.getTime() < Date.now()) {
    return { valid: false, error: "Pickup time cannot be in the past" };
  }

  return { valid: true };
}
```

- [ ] **Step 5: Write payment verification state machine**

Create `modules/payment/verification.ts`:
```ts
import type { OrderStatus } from "@/lib/constants";

const STATUS_TRANSITIONS: Record<string, string[]> = {
  PENDING: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

export function getNextStatuses(currentStatus: string): string[] {
  return STATUS_TRANSITIONS[currentStatus] ?? [];
}

export function canTransitionStatus(
  from: string,
  to: string,
): boolean {
  return getNextStatuses(from).includes(to);
}
```

- [ ] **Step 6: Run tests to verify they pass**

```bash
npx vitest run tests/modules/ordering/validation.test.ts tests/modules/payment/verification.test.ts
```

Expected: PASS — all 11 tests pass.

- [ ] **Step 7: Write orders module**

Create `modules/ordering/orders.ts`:
```ts
import { prisma } from "@/lib/prisma";
import { generateOrderNumber } from "@/lib/utils";
import { canTransitionStatus } from "@/modules/payment/verification";
import { triggerOrderUpdate, triggerNewOrder } from "@/modules/notifications/pusher";
import QRCode from "qrcode";

export async function createOrder(data: {
  userId: string;
  items: { dishId: string; quantity: number }[];
  paymentMethod: "GCASH" | "CASH_ON_PICKUP";
  pickupTime: Date;
  screenshotUrl?: string;
  isAdvanceOrder?: boolean;
}) {
  const dishes = await prisma.dish.findMany({
    where: { id: { in: data.items.map((i) => i.dishId) } },
  });

  const dishMap = new Map(dishes.map((d) => [d.id, d]));

  let totalPrice = 0;
  const orderItems = data.items.map((item) => {
    const dish = dishMap.get(item.dishId);
    if (!dish) throw new Error(`Dish ${item.dishId} not found`);
    const unitPrice = Number(dish.price);
    totalPrice += unitPrice * item.quantity;
    return {
      dishId: item.dishId,
      quantity: item.quantity,
      unitPrice,
    };
  });

  const orderNumber = generateOrderNumber();
  const qrCode = await QRCode.toDataURL(orderNumber);

  const order = await prisma.order.create({
    data: {
      userId: data.userId,
      orderNumber,
      qrCode,
      totalPrice,
      status: data.paymentMethod === "CASH_ON_PICKUP" ? "PREPARING" : "PENDING",
      paymentMethod: data.paymentMethod,
      paymentStatus: "PENDING",
      screenshotUrl: data.screenshotUrl,
      pickupTime: data.pickupTime,
      isAdvanceOrder: data.isAdvanceOrder ?? false,
      orderItems: {
        create: orderItems,
      },
    },
    include: { orderItems: { include: { dish: true } } },
  });

  // Update menu schedule order counts
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (const item of data.items) {
    await prisma.menuSchedule.updateMany({
      where: { dishId: item.dishId, date: today },
      data: { orderCount: { increment: item.quantity } },
    });
  }

  await triggerNewOrder({
    id: order.id,
    orderNumber: order.orderNumber,
    totalPrice: Number(order.totalPrice),
  });

  return order;
}

export async function getOrderById(id: string) {
  return prisma.order.findUnique({
    where: { id },
    include: {
      orderItems: { include: { dish: true } },
      user: { select: { name: true, email: true, phone: true } },
    },
  });
}

export async function getOrdersByUserId(userId: string) {
  return prisma.order.findMany({
    where: { userId },
    include: { orderItems: { include: { dish: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function updateOrderStatus(
  orderId: string,
  newStatus: string,
) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw new Error("Order not found");

  if (!canTransitionStatus(order.status, newStatus)) {
    throw new Error(
      `Cannot transition from ${order.status} to ${newStatus}`,
    );
  }

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: { status: newStatus as any },
  });

  await triggerOrderUpdate(orderId, newStatus);

  return updated;
}

export async function verifyPayment(orderId: string) {
  return prisma.order.update({
    where: { id: orderId },
    data: { paymentStatus: "VERIFIED" },
  });
}

export async function getOrderByQrCode(orderNumber: string) {
  return prisma.order.findUnique({
    where: { orderNumber },
    include: {
      orderItems: { include: { dish: true } },
      user: { select: { name: true, email: true, phone: true } },
    },
  });
}
```

- [ ] **Step 8: Write order API routes**

Create `app/api/orders/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { createOrder } from "@/modules/ordering/orders";
import { validateOrderItems, validatePickupTime } from "@/modules/ordering/validation";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { items, paymentMethod, pickupTime, screenshotUrl } = body;

  const itemsValidation = validateOrderItems(items ?? []);
  if (!itemsValidation.valid) {
    return NextResponse.json({ error: itemsValidation.error }, { status: 400 });
  }

  const timeValidation = validatePickupTime(new Date(pickupTime));
  if (!timeValidation.valid) {
    return NextResponse.json({ error: timeValidation.error }, { status: 400 });
  }

  if (!["GCASH", "CASH_ON_PICKUP"].includes(paymentMethod)) {
    return NextResponse.json(
      { error: "Invalid payment method" },
      { status: 400 },
    );
  }

  try {
    const order = await createOrder({
      userId: session.user.id,
      items,
      paymentMethod,
      pickupTime: new Date(pickupTime),
      screenshotUrl,
    });

    return NextResponse.json(order, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message ?? "Failed to create order" },
      { status: 500 },
    );
  }
}
```

Create `app/api/orders/[id]/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { getOrderById, updateOrderStatus } from "@/modules/ordering/orders";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const order = await getOrderById(id);

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  // Customers can only see their own orders
  if (!isAdmin(session) && order.userId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json(order);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const { status } = await request.json();

  try {
    const order = await updateOrderStatus(id, status);
    return NextResponse.json(order);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message ?? "Failed to update order" },
      { status: 400 },
    );
  }
}
```

Create `app/api/orders/[id]/verify/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { verifyPayment, updateOrderStatus } from "@/modules/ordering/orders";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    await verifyPayment(id);
    const order = await updateOrderStatus(id, "PREPARING");
    return NextResponse.json(order);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message ?? "Failed to verify payment" },
      { status: 400 },
    );
  }
}
```

- [ ] **Step 9: Commit**

```bash
git add modules/ordering/ modules/payment/ app/api/orders/ tests/modules/ordering/ tests/modules/payment/
git commit -m "feat: order creation, payment verification, and order API routes"
```

---

## Task 11: Checkout Page & Payment UI

**Files:**
- Create: `app/(customer)/layout.tsx`
- Create: `app/(customer)/checkout/page.tsx`
- Create: `components/payment/gcash-qr-display.tsx`
- Create: `components/payment/cash-pickup-select.tsx`
- Create: `components/payment/screenshot-upload.tsx`

- [ ] **Step 1: Create customer layout**

Create `app/(customer)/layout.tsx`:
```tsx
import { redirect } from "next/navigation";
import { getSession } from "@/modules/auth/helpers";
import { CustomerNav } from "@/components/layouts/customer-nav";
import { AnnouncementBanner } from "@/components/layouts/announcement-banner";
import { CartProvider } from "@/components/cart/cart-provider";
import { getBusinessConfig } from "@/modules/menu/config";

export default async function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const config = await getBusinessConfig();

  return (
    <CartProvider>
      <AnnouncementBanner
        text={config.announcementText ?? ""}
        active={config.announcementActive}
      />
      <CustomerNav user={session.user} />
      <main className="flex-1 max-w-6xl mx-auto px-4 py-8 w-full">
        {children}
      </main>
    </CartProvider>
  );
}
```

- [ ] **Step 2: Create payment UI components**

Create `components/payment/gcash-qr-display.tsx`:
```tsx
"use client";

import Image from "next/image";
import { Card } from "@/components/ui/card";

type GcashQrDisplayProps = {
  qrUrl: string | null;
  gcashNumber: string | null;
};

export function GcashQrDisplay({ qrUrl, gcashNumber }: GcashQrDisplayProps) {
  if (!qrUrl) {
    return (
      <Card className="text-center p-6">
        <p className="text-muted">GCash QR code not configured yet.</p>
        <p className="text-sm text-muted mt-1">
          Please contact the store for payment instructions.
        </p>
      </Card>
    );
  }

  return (
    <Card className="text-center p-6">
      <h3 className="font-heading font-bold text-lg mb-4">
        Pay via GCash
      </h3>
      <div className="relative w-64 h-64 mx-auto mb-4">
        <Image
          src={qrUrl}
          alt="GCash QR Code"
          fill
          className="object-contain rounded-xl"
        />
      </div>
      {gcashNumber && (
        <p className="text-muted text-sm">
          Or send to: <span className="font-mono font-bold text-foreground">{gcashNumber}</span>
        </p>
      )}
      <p className="text-sm text-muted mt-4">
        After paying, upload a screenshot of your payment confirmation below.
      </p>
    </Card>
  );
}
```

Create `components/payment/screenshot-upload.tsx`:
```tsx
"use client";

import { useState, useRef } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type ScreenshotUploadProps = {
  onUpload: (publicUrl: string) => void;
};

export function ScreenshotUpload({ onUpload }: ScreenshotUploadProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setPreview(URL.createObjectURL(file));
    setUploading(true);

    try {
      // Get presigned URL
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          contentType: file.type,
          size: file.size,
          folder: "payments",
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error);
      }

      const { uploadUrl, publicUrl } = await res.json();

      // Upload to R2
      await fetch(uploadUrl, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type },
      });

      onUpload(publicUrl);
    } catch (error) {
      console.error("Upload failed:", error);
      setPreview(null);
    } finally {
      setUploading(false);
    }
  }

  return (
    <Card className="p-4">
      <h4 className="font-semibold mb-3">Upload Payment Screenshot</h4>

      {preview ? (
        <div className="relative w-full h-48 mb-3">
          <Image
            src={preview}
            alt="Payment screenshot"
            fill
            className="object-contain rounded-xl"
          />
        </div>
      ) : (
        <div
          onClick={() => fileRef.current?.click()}
          className="w-full h-32 border-2 border-dashed border-border rounded-xl flex items-center justify-center cursor-pointer hover:border-primary transition-colors mb-3"
        >
          <span className="text-muted text-sm">
            Click to upload screenshot
          </span>
        </div>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {uploading && (
        <p className="text-sm text-muted text-center">Uploading...</p>
      )}
    </Card>
  );
}
```

Create `components/payment/cash-pickup-select.tsx`:
```tsx
"use client";

import { Card } from "@/components/ui/card";

type CashPickupSelectProps = {
  selected: boolean;
  onSelect: () => void;
};

export function CashPickupSelect({ selected, onSelect }: CashPickupSelectProps) {
  return (
    <Card
      hover
      className={`cursor-pointer p-4 ${selected ? "border-primary border-2" : ""}`}
    >
      <button onClick={onSelect} className="w-full text-left">
        <div className="flex items-center gap-3">
          <span className="text-2xl">💵</span>
          <div>
            <h4 className="font-heading font-bold">Cash on Pickup</h4>
            <p className="text-sm text-muted">
              Pay with cash when you pick up your order. You&apos;ll receive
              a QR code to show at the counter.
            </p>
          </div>
          {selected && (
            <span className="ml-auto text-primary text-xl">✓</span>
          )}
        </div>
      </button>
    </Card>
  );
}
```

- [ ] **Step 3: Create checkout page**

Create `app/(customer)/checkout/page.tsx`:
```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/cart/cart-provider";
import { GcashQrDisplay } from "@/components/payment/gcash-qr-display";
import { CashPickupSelect } from "@/components/payment/cash-pickup-select";
import { ScreenshotUpload } from "@/components/payment/screenshot-upload";
import { CartItemRow } from "@/components/cart/cart-item";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import toast from "react-hot-toast";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, total, updateItemQuantity, removeItem, clearCart } = useCart();
  const [paymentMethod, setPaymentMethod] = useState<
    "GCASH" | "CASH_ON_PICKUP" | null
  >(null);
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const pickupTime = new Date();
  pickupTime.setMinutes(pickupTime.getMinutes() + 30);

  async function handlePlaceOrder() {
    if (!paymentMethod) {
      toast.error("Please select a payment method");
      return;
    }
    if (paymentMethod === "GCASH" && !screenshotUrl) {
      toast.error("Please upload your GCash payment screenshot");
      return;
    }
    if (items.length === 0) {
      toast.error("Your cart is empty");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({
            dishId: i.dishId,
            quantity: i.quantity,
          })),
          paymentMethod,
          pickupTime: pickupTime.toISOString(),
          screenshotUrl,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error);
      }

      const order = await res.json();
      clearCart();
      toast.success("Order placed!");
      router.push(`/orders/${order.id}`);
    } catch (error: any) {
      toast.error(error.message ?? "Failed to place order");
    } finally {
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="text-4xl mb-4">🛒</div>
        <h1 className="font-heading font-bold text-2xl mb-2">Cart is empty</h1>
        <p className="text-muted">Add some dishes from the menu first!</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="font-heading font-bold text-3xl">Checkout</h1>

      {/* Order Summary */}
      <Card className="p-4">
        <h2 className="font-heading font-bold text-lg mb-3">Your Order</h2>
        {items.map((item) => (
          <CartItemRow
            key={item.dishId}
            item={item}
            onUpdateQuantity={(q) => updateItemQuantity(item.dishId, q)}
            onRemove={() => removeItem(item.dishId)}
          />
        ))}
        <div className="flex justify-between items-center mt-4 pt-4 border-t border-border">
          <span className="font-heading font-bold text-lg">Total</span>
          <span className="font-heading font-bold text-2xl text-primary">
            {formatCurrency(total)}
          </span>
        </div>
      </Card>

      {/* Payment Method */}
      <div>
        <h2 className="font-heading font-bold text-lg mb-3">Payment Method</h2>
        <div className="space-y-3">
          <Card
            hover
            className={`cursor-pointer p-4 ${paymentMethod === "GCASH" ? "border-primary border-2" : ""}`}
          >
            <button
              onClick={() => setPaymentMethod("GCASH")}
              className="w-full text-left flex items-center gap-3"
            >
              <span className="text-2xl">📱</span>
              <div>
                <h4 className="font-heading font-bold">GCash</h4>
                <p className="text-sm text-muted">
                  Pay via GCash and upload screenshot
                </p>
              </div>
              {paymentMethod === "GCASH" && (
                <span className="ml-auto text-primary text-xl">✓</span>
              )}
            </button>
          </Card>

          <CashPickupSelect
            selected={paymentMethod === "CASH_ON_PICKUP"}
            onSelect={() => setPaymentMethod("CASH_ON_PICKUP")}
          />
        </div>
      </div>

      {/* GCash Payment Flow */}
      {paymentMethod === "GCASH" && (
        <div className="space-y-4">
          <GcashQrDisplay qrUrl={null} gcashNumber={null} />
          <ScreenshotUpload onUpload={setScreenshotUrl} />
        </div>
      )}

      {/* Place Order */}
      <Button
        className="w-full"
        size="lg"
        loading={submitting}
        onClick={handlePlaceOrder}
      >
        {paymentMethod === "CASH_ON_PICKUP"
          ? "Place Order — Pay at Pickup"
          : "Place Order"}
      </Button>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add app/(customer)/ components/payment/
git commit -m "feat: checkout page with GCash and Cash on Pickup payment"
```

---

## Task 12: Customer Dashboard & Order Detail Pages

**Files:**
- Create: `app/(customer)/dashboard/page.tsx`
- Create: `app/(customer)/orders/page.tsx`
- Create: `app/(customer)/orders/[id]/page.tsx`
- Create: `app/(customer)/profile/page.tsx`
- Create: `components/orders/order-card.tsx`
- Create: `components/orders/order-status.tsx`
- Create: `components/orders/order-qr.tsx`

- [ ] **Step 1: Create order UI components**

Create `components/orders/order-status.tsx`:
```tsx
import { Badge } from "@/components/ui/badge";

const STATUS_CONFIG: Record<
  string,
  { label: string; variant: "default" | "warning" | "primary" | "success" | "danger" }
> = {
  PENDING: { label: "Pending Payment", variant: "warning" },
  PREPARING: { label: "Preparing", variant: "primary" },
  READY: { label: "Ready for Pickup", variant: "success" },
  COMPLETED: { label: "Completed", variant: "default" },
  CANCELLED: { label: "Cancelled", variant: "danger" },
};

export function OrderStatusBadge({ status }: { status: string }) {
  const config = STATUS_CONFIG[status] ?? {
    label: status,
    variant: "default" as const,
  };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}

const STEPS = ["PENDING", "PREPARING", "READY", "COMPLETED"];

export function OrderStatusTracker({ status }: { status: string }) {
  const currentIndex = STEPS.indexOf(status);
  const isCancelled = status === "CANCELLED";

  return (
    <div className="flex items-center gap-2 w-full">
      {STEPS.map((step, index) => (
        <div key={step} className="flex items-center flex-1">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
              isCancelled
                ? "bg-error/20 text-error"
                : index <= currentIndex
                  ? "bg-primary text-white"
                  : "bg-border text-muted"
            }`}
          >
            {index + 1}
          </div>
          {index < STEPS.length - 1 && (
            <div
              className={`flex-1 h-0.5 mx-1 ${
                index < currentIndex ? "bg-primary" : "bg-border"
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
}
```

Create `components/orders/order-qr.tsx`:
```tsx
"use client";

import Image from "next/image";
import { Card } from "@/components/ui/card";

type OrderQrProps = {
  qrCode: string;
  orderNumber: string;
};

export function OrderQr({ qrCode, orderNumber }: OrderQrProps) {
  return (
    <Card className="text-center p-6">
      <h3 className="font-heading font-bold text-lg mb-2">Pickup QR Code</h3>
      <p className="text-sm text-muted mb-4">
        Show this at the counter when picking up
      </p>
      <Image
        src={qrCode}
        alt={`QR code for order ${orderNumber}`}
        width={200}
        height={200}
        className="mx-auto"
      />
      <p className="font-mono font-bold text-lg mt-3 text-primary">
        {orderNumber}
      </p>
    </Card>
  );
}
```

Create `components/orders/order-card.tsx`:
```tsx
"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { OrderStatusBadge } from "./order-status";
import { formatCurrency, formatDate } from "@/lib/utils";

type OrderCardProps = {
  order: {
    id: string;
    orderNumber: string;
    status: string;
    totalPrice: number;
    paymentMethod: string;
    createdAt: string;
    orderItems: Array<{ quantity: number; dish: { name: string } }>;
  };
};

export function OrderCard({ order }: OrderCardProps) {
  const itemSummary = order.orderItems
    .map((i) => `${i.quantity}× ${i.dish.name}`)
    .join(", ");

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
    >
      <Link href={`/orders/${order.id}`}>
        <Card hover className="p-4">
          <div className="flex items-start justify-between mb-2">
            <div>
              <span className="font-mono text-sm font-bold text-primary">
                {order.orderNumber}
              </span>
              <p className="text-xs text-muted">{formatDate(order.createdAt)}</p>
            </div>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="text-sm text-muted truncate mb-2">{itemSummary}</p>
          <div className="flex items-center justify-between">
            <span className="font-heading font-bold text-primary">
              {formatCurrency(order.totalPrice)}
            </span>
            <span className="text-xs text-muted">
              {order.paymentMethod === "GCASH" ? "📱 GCash" : "💵 Cash"}
            </span>
          </div>
        </Card>
      </Link>
    </motion.div>
  );
}
```

- [ ] **Step 2: Create customer dashboard page**

Create `app/(customer)/dashboard/page.tsx`:
```tsx
import { requireAuth } from "@/modules/auth/helpers";
import { getOrdersByUserId } from "@/modules/ordering/orders";
import { OrderCard } from "@/components/orders/order-card";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default async function CustomerDashboard() {
  const user = await requireAuth();
  const orders = await getOrdersByUserId(user.id);

  const activeOrders = orders.filter(
    (o) => !["COMPLETED", "CANCELLED"].includes(o.status),
  );
  const pastOrders = orders.filter((o) =>
    ["COMPLETED", "CANCELLED"].includes(o.status),
  );

  return (
    <div>
      <h1 className="font-heading font-bold text-3xl mb-6">My Dashboard</h1>

      {activeOrders.length > 0 && (
        <section className="mb-8">
          <h2 className="font-heading font-bold text-xl mb-4">
            Active Orders
          </h2>
          <div className="space-y-3">
            {activeOrders.map((order) => (
              <OrderCard
                key={order.id}
                order={{
                  ...order,
                  totalPrice: Number(order.totalPrice),
                  createdAt: order.createdAt.toISOString(),
                  orderItems: order.orderItems.map((i) => ({
                    ...i,
                    dish: i.dish,
                  })),
                }}
              />
            ))}
          </div>
        </section>
      )}

      {activeOrders.length === 0 && (
        <div className="text-center py-12 mb-8">
          <div className="text-4xl mb-3">🍽</div>
          <p className="text-muted mb-4">No active orders</p>
          <Link href="/menu">
            <Button>Order Something</Button>
          </Link>
        </div>
      )}

      {pastOrders.length > 0 && (
        <section>
          <h2 className="font-heading font-bold text-xl mb-4">
            Past Orders
          </h2>
          <div className="space-y-3">
            {pastOrders.slice(0, 10).map((order) => (
              <OrderCard
                key={order.id}
                order={{
                  ...order,
                  totalPrice: Number(order.totalPrice),
                  createdAt: order.createdAt.toISOString(),
                  orderItems: order.orderItems.map((i) => ({
                    ...i,
                    dish: i.dish,
                  })),
                }}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Create order detail page with real-time tracking**

Create `app/(customer)/orders/[id]/page.tsx`:
```tsx
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { OrderStatusBadge, OrderStatusTracker } from "@/components/orders/order-status";
import { OrderQr } from "@/components/orders/order-qr";
import { formatCurrency, formatDate } from "@/lib/utils";
import { usePusherChannel } from "@/modules/notifications/use-pusher";

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/orders/${id}`)
      .then((r) => r.json())
      .then(setOrder)
      .finally(() => setLoading(false));
  }, [id]);

  usePusherChannel(`order-${id}`, "status-update", (data: any) => {
    setOrder((prev: any) => (prev ? { ...prev, status: data.status } : prev));
  });

  if (loading) {
    return <div className="text-center py-12 text-muted">Loading...</div>;
  }

  if (!order) {
    return <div className="text-center py-12 text-muted">Order not found</div>;
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-heading font-bold text-2xl">
          Order {order.orderNumber}
        </h1>
        <OrderStatusBadge status={order.status} />
      </div>

      <OrderStatusTracker status={order.status} />

      {order.qrCode && order.status !== "COMPLETED" && order.status !== "CANCELLED" && (
        <OrderQr qrCode={order.qrCode} orderNumber={order.orderNumber} />
      )}

      <Card className="p-4">
        <h3 className="font-heading font-bold mb-3">Items</h3>
        {order.orderItems.map((item: any) => (
          <div
            key={item.id}
            className="flex justify-between py-2 border-b border-border last:border-0"
          >
            <span>
              {item.quantity}× {item.dish.name}
            </span>
            <span className="font-bold">
              {formatCurrency(Number(item.unitPrice) * item.quantity)}
            </span>
          </div>
        ))}
        <div className="flex justify-between pt-3 mt-3 border-t border-border font-heading font-bold text-lg">
          <span>Total</span>
          <span className="text-primary">
            {formatCurrency(Number(order.totalPrice))}
          </span>
        </div>
      </Card>

      <Card className="p-4 text-sm text-muted space-y-1">
        <p>Payment: {order.paymentMethod === "GCASH" ? "📱 GCash" : "💵 Cash on Pickup"}</p>
        <p>Pickup: {formatDate(order.pickupTime)}</p>
        <p>Ordered: {formatDate(order.createdAt)}</p>
      </Card>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add app/(customer)/ components/orders/
git commit -m "feat: customer dashboard, order detail with real-time tracking"
```

---

## Task 13: Admin Dashboard, Order Management & QR Scanner

**Files:**
- Create: `app/(admin)/layout.tsx`
- Create: `app/(admin)/dashboard/page.tsx`
- Create: `app/(admin)/orders/page.tsx`
- Create: `app/(admin)/orders/[id]/page.tsx`
- Create: `app/(admin)/menu/page.tsx`
- Create: `app/(admin)/menu/new/page.tsx`
- Create: `app/(admin)/menu/[id]/edit/page.tsx`
- Create: `app/(admin)/config/page.tsx`
- Create: `app/(admin)/scan/page.tsx`
- Create: `components/admin/order-table.tsx`
- Create: `components/admin/dish-form.tsx`
- Create: `components/admin/config-form.tsx`
- Create: `components/admin/payment-verify.tsx`
- Create: `components/admin/qr-scanner.tsx`
- Create: `components/layouts/admin-sidebar.tsx`

- [ ] **Step 1: Create admin sidebar**

Create `components/layouts/admin-sidebar.tsx`:
```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme/theme-toggle";

const NAV_ITEMS = [
  { href: "/admin/dashboard", label: "Dashboard", icon: "📊" },
  { href: "/admin/orders", label: "Orders", icon: "📦" },
  { href: "/admin/menu", label: "Menu", icon: "🍽" },
  { href: "/admin/scan", label: "QR Scanner", icon: "📷" },
  { href: "/admin/config", label: "Settings", icon: "⚙️" },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-surface border-r border-border min-h-screen p-4 flex flex-col">
      <Link
        href="/admin/dashboard"
        className="font-heading font-extrabold text-xl bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent mb-8 block"
      >
        🔥 Roaster Tan
      </Link>

      <nav className="flex-1 space-y-1">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
              pathname.startsWith(item.href)
                ? "bg-primary/10 text-primary"
                : "text-muted hover:text-foreground hover:bg-surface-hover",
            )}
          >
            <span>{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="pt-4 border-t border-border">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted">Admin Panel</span>
          <ThemeToggle />
        </div>
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: Create admin layout**

Create `app/(admin)/layout.tsx`:
```tsx
import { redirect } from "next/navigation";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { AdminSidebar } from "@/components/layouts/admin-sidebar";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  if (!isAdmin(session)) redirect("/");

  return (
    <div className="flex min-h-screen">
      <AdminSidebar />
      <main className="flex-1 p-8 overflow-y-auto">{children}</main>
    </div>
  );
}
```

- [ ] **Step 3: Create admin order table**

Create `components/admin/order-table.tsx`:
```tsx
"use client";

import { useState } from "react";
import { OrderStatusBadge } from "@/components/orders/order-status";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { getNextStatuses } from "@/modules/payment/verification";
import toast from "react-hot-toast";

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  totalPrice: number;
  createdAt: string;
  user: { name: string; email: string };
  orderItems: Array<{ quantity: number; dish: { name: string } }>;
};

type OrderTableProps = {
  orders: Order[];
  onRefresh: () => void;
};

export function OrderTable({ orders, onRefresh }: OrderTableProps) {
  const [updating, setUpdating] = useState<string | null>(null);

  async function handleStatusUpdate(orderId: string, newStatus: string) {
    setUpdating(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error("Failed to update");
      toast.success(`Order updated to ${newStatus}`);
      onRefresh();
    } catch {
      toast.error("Failed to update order");
    } finally {
      setUpdating(null);
    }
  }

  async function handleVerifyPayment(orderId: string) {
    setUpdating(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}/verify`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Failed to verify");
      toast.success("Payment verified!");
      onRefresh();
    } catch {
      toast.error("Failed to verify payment");
    } finally {
      setUpdating(null);
    }
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-muted">
            <th className="pb-3 font-medium">Order</th>
            <th className="pb-3 font-medium">Customer</th>
            <th className="pb-3 font-medium">Items</th>
            <th className="pb-3 font-medium">Total</th>
            <th className="pb-3 font-medium">Payment</th>
            <th className="pb-3 font-medium">Status</th>
            <th className="pb-3 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            const nextStatuses = getNextStatuses(order.status);
            const itemSummary = order.orderItems
              .map((i) => `${i.quantity}× ${i.dish.name}`)
              .join(", ");

            return (
              <tr key={order.id} className="border-b border-border">
                <td className="py-3">
                  <span className="font-mono font-bold text-primary">
                    {order.orderNumber}
                  </span>
                  <p className="text-xs text-muted">
                    {formatDate(order.createdAt)}
                  </p>
                </td>
                <td className="py-3">
                  <p className="font-medium">{order.user.name}</p>
                  <p className="text-xs text-muted">{order.user.email}</p>
                </td>
                <td className="py-3 max-w-[200px] truncate">{itemSummary}</td>
                <td className="py-3 font-bold">
                  {formatCurrency(order.totalPrice)}
                </td>
                <td className="py-3">
                  <Badge
                    variant={
                      order.paymentStatus === "VERIFIED"
                        ? "success"
                        : order.paymentStatus === "FAILED"
                          ? "danger"
                          : "warning"
                    }
                  >
                    {order.paymentMethod === "GCASH" ? "📱" : "💵"}{" "}
                    {order.paymentStatus}
                  </Badge>
                </td>
                <td className="py-3">
                  <OrderStatusBadge status={order.status} />
                </td>
                <td className="py-3">
                  <div className="flex gap-2 flex-wrap">
                    {order.paymentStatus === "PENDING" &&
                      order.paymentMethod === "GCASH" && (
                        <Button
                          size="sm"
                          variant="secondary"
                          loading={updating === order.id}
                          onClick={() => handleVerifyPayment(order.id)}
                        >
                          Verify Payment
                        </Button>
                      )}
                    {nextStatuses.map((s) => (
                      <Button
                        key={s}
                        size="sm"
                        variant={s === "CANCELLED" ? "danger" : "outline"}
                        loading={updating === order.id}
                        onClick={() => handleStatusUpdate(order.id, s)}
                      >
                        {s}
                      </Button>
                    ))}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 4: Create admin dashboard and order pages**

Create `app/(admin)/dashboard/page.tsx`:
```tsx
import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

export default async function AdminDashboard() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [totalOrders, todayOrders, pendingPayments, totalRevenue] =
    await Promise.all([
      prisma.order.count(),
      prisma.order.count({
        where: { createdAt: { gte: today } },
      }),
      prisma.order.count({
        where: { paymentStatus: "PENDING" },
      }),
      prisma.order.aggregate({
        _sum: { totalPrice: true },
        where: { paymentStatus: "VERIFIED" },
      }),
    ]);

  const stats = [
    { label: "Total Orders", value: totalOrders, icon: "📦" },
    { label: "Today's Orders", value: todayOrders, icon: "🔥" },
    { label: "Pending Payments", value: pendingPayments, icon: "⏳" },
    {
      label: "Total Revenue",
      value: formatCurrency(Number(totalRevenue._sum.totalPrice ?? 0)),
      icon: "💰",
    },
  ];

  return (
    <div>
      <h1 className="font-heading font-bold text-3xl mb-8">Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="p-6">
            <div className="text-3xl mb-2">{stat.icon}</div>
            <p className="text-muted text-sm">{stat.label}</p>
            <p className="font-heading font-bold text-2xl mt-1">
              {stat.value}
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}
```

Create `app/(admin)/orders/page.tsx`:
```tsx
"use client";

import { useEffect, useState } from "react";
import { OrderTable } from "@/components/admin/order-table";
import { usePusherChannel } from "@/modules/notifications/use-pusher";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchOrders() {
    const res = await fetch("/api/orders?admin=true");
    const data = await res.json();
    setOrders(data);
    setLoading(false);
  }

  useEffect(() => {
    fetchOrders();
  }, []);

  usePusherChannel("admin-orders", "new-order", () => {
    fetchOrders();
  });

  usePusherChannel("admin-orders", "order-updated", () => {
    fetchOrders();
  });

  return (
    <div>
      <h1 className="font-heading font-bold text-3xl mb-8">Orders</h1>
      {loading ? (
        <p className="text-muted">Loading orders...</p>
      ) : orders.length === 0 ? (
        <p className="text-muted">No orders yet.</p>
      ) : (
        <OrderTable orders={orders} onRefresh={fetchOrders} />
      )}
    </div>
  );
}
```

- [ ] **Step 5: Create QR scanner page**

Create `components/admin/qr-scanner.tsx`:
```tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type QrScannerProps = {
  onScan: (data: string) => void;
};

export function QrScanner({ onScan }: QrScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!active) return;

    let stream: MediaStream;
    let animationId: number;

    async function startCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          scan();
        }
      } catch {
        setError("Camera access denied. Please allow camera permissions.");
        setActive(false);
      }
    }

    function scan() {
      if (!videoRef.current || !canvasRef.current) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");

      if (video.readyState === video.HAVE_ENOUGH_DATA && ctx) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        // Use BarcodeDetector API if available
        if ("BarcodeDetector" in window) {
          const detector = new (window as any).BarcodeDetector({
            formats: ["qr_code"],
          });
          detector
            .detect(canvas)
            .then((barcodes: any[]) => {
              if (barcodes.length > 0) {
                onScan(barcodes[0].rawValue);
                setActive(false);
              }
            })
            .catch(() => {});
        }
      }

      animationId = requestAnimationFrame(scan);
    }

    startCamera();

    return () => {
      cancelAnimationFrame(animationId);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [active, onScan]);

  return (
    <Card className="p-4 text-center">
      {!active ? (
        <div>
          <p className="text-muted mb-4">
            Scan a customer&apos;s order QR code to verify pickup
          </p>
          <Button onClick={() => setActive(true)}>Open Camera</Button>
          {error && <p className="text-error text-sm mt-2">{error}</p>}
        </div>
      ) : (
        <div>
          <video
            ref={videoRef}
            className="w-full max-w-md mx-auto rounded-xl"
            playsInline
            muted
          />
          <canvas ref={canvasRef} className="hidden" />
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => setActive(false)}
          >
            Stop Scanning
          </Button>
        </div>
      )}
    </Card>
  );
}
```

Create `app/(admin)/scan/page.tsx`:
```tsx
"use client";

import { useState } from "react";
import { QrScanner } from "@/components/admin/qr-scanner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { OrderStatusBadge } from "@/components/orders/order-status";
import { formatCurrency } from "@/lib/utils";
import toast from "react-hot-toast";

export default function ScanPage() {
  const [scannedOrder, setScannedOrder] = useState<any>(null);

  async function handleScan(orderNumber: string) {
    try {
      const res = await fetch(`/api/orders?orderNumber=${orderNumber}`);
      if (!res.ok) throw new Error("Order not found");
      const order = await res.json();
      setScannedOrder(order);
      toast.success(`Found order ${orderNumber}`);
    } catch {
      toast.error("Order not found");
    }
  }

  async function handleCompleteOrder() {
    if (!scannedOrder) return;
    try {
      // Verify payment if cash on pickup
      if (scannedOrder.paymentStatus === "PENDING") {
        await fetch(`/api/orders/${scannedOrder.id}/verify`, {
          method: "POST",
        });
      }

      // Mark as completed
      await fetch(`/api/orders/${scannedOrder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "COMPLETED" }),
      });

      toast.success("Order completed!");
      setScannedOrder(null);
    } catch {
      toast.error("Failed to complete order");
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="font-heading font-bold text-3xl mb-8">QR Scanner</h1>

      <QrScanner onScan={handleScan} />

      {scannedOrder && (
        <Card className="mt-6 p-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="font-heading font-bold text-xl">
                {scannedOrder.orderNumber}
              </h2>
              <p className="text-muted">{scannedOrder.user.name}</p>
            </div>
            <OrderStatusBadge status={scannedOrder.status} />
          </div>

          <div className="space-y-2 mb-4">
            {scannedOrder.orderItems?.map((item: any) => (
              <div key={item.id} className="flex justify-between text-sm">
                <span>
                  {item.quantity}× {item.dish.name}
                </span>
                <span>{formatCurrency(Number(item.unitPrice) * item.quantity)}</span>
              </div>
            ))}
          </div>

          <div className="flex justify-between font-heading font-bold text-lg border-t border-border pt-3">
            <span>Total</span>
            <span className="text-primary">
              {formatCurrency(Number(scannedOrder.totalPrice))}
            </span>
          </div>

          <Button
            className="w-full mt-4"
            size="lg"
            onClick={handleCompleteOrder}
          >
            Complete Order & Collect Payment
          </Button>
        </Card>
      )}
    </div>
  );
}
```

- [ ] **Step 6: Create admin menu management and config pages**

Create `components/admin/dish-form.tsx`:
```tsx
"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DIETARY_TAGS } from "@/lib/constants";
import toast from "react-hot-toast";

type DishFormProps = {
  dish?: {
    id: string;
    name: string;
    description: string;
    imageUrl: string;
    price: number;
    costPrice: number;
    ingredients: string;
    tags: string[];
    orderLimit: number | null;
    available: boolean;
  };
  onSubmit: (data: any) => Promise<void>;
};

export function DishForm({ dish, onSubmit }: DishFormProps) {
  const [loading, setLoading] = useState(false);
  const [tags, setTags] = useState<string[]>(dish?.tags ?? []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    const form = new FormData(e.currentTarget);
    const data = {
      name: form.get("name") as string,
      description: form.get("description") as string,
      imageUrl: dish?.imageUrl ?? "/placeholder-dish.jpg",
      price: Number(form.get("price")),
      costPrice: Number(form.get("costPrice")),
      ingredients: form.get("ingredients") as string,
      tags,
      orderLimit: form.get("orderLimit")
        ? Number(form.get("orderLimit"))
        : null,
      available: form.get("available") === "on",
    };

    try {
      await onSubmit(data);
      toast.success(dish ? "Dish updated!" : "Dish created!");
    } catch {
      toast.error("Failed to save dish");
    } finally {
      setLoading(false);
    }
  }

  function toggleTag(tag: string) {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <Card className="p-6 space-y-4">
        <Input
          label="Dish Name"
          name="name"
          defaultValue={dish?.name}
          required
          placeholder="e.g. Chicken Adobo Bowl"
        />
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium">Description</label>
          <textarea
            name="description"
            defaultValue={dish?.description}
            required
            rows={3}
            className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-foreground placeholder:text-muted outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            placeholder="Describe the dish..."
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Price (₱)"
            name="price"
            type="number"
            step="0.01"
            defaultValue={dish ? Number(dish.price) : ""}
            required
          />
          <Input
            label="Cost Price (₱)"
            name="costPrice"
            type="number"
            step="0.01"
            defaultValue={dish ? Number(dish.costPrice) : ""}
            required
          />
        </div>
        <Input
          label="Ingredients"
          name="ingredients"
          defaultValue={dish?.ingredients}
          required
          placeholder="Chicken, soy sauce, vinegar..."
        />
        <Input
          label="Order Limit (leave empty for unlimited)"
          name="orderLimit"
          type="number"
          defaultValue={dish?.orderLimit ?? ""}
        />
        <div>
          <label className="text-sm font-medium mb-2 block">
            Dietary Tags
          </label>
          <div className="flex flex-wrap gap-2">
            {DIETARY_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
              >
                <Badge
                  variant={tags.includes(tag) ? "primary" : "default"}
                  className="cursor-pointer"
                >
                  {tag}
                </Badge>
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            name="available"
            id="available"
            defaultChecked={dish?.available ?? true}
            className="rounded"
          />
          <label htmlFor="available" className="text-sm">
            Available for ordering
          </label>
        </div>
        <Button type="submit" loading={loading} className="w-full">
          {dish ? "Update Dish" : "Create Dish"}
        </Button>
      </Card>
    </form>
  );
}
```

Create `app/(admin)/menu/page.tsx`:
```tsx
import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import { TagBadge } from "@/components/menu/tag-badge";
import Link from "next/link";
import Image from "next/image";

export default async function AdminMenuPage() {
  const dishes = await prisma.dish.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="font-heading font-bold text-3xl">Menu Management</h1>
        <Link href="/admin/menu/new">
          <Button>+ Add Dish</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {dishes.map((dish) => (
          <Card key={dish.id} className="overflow-hidden">
            <div className="relative h-40 -mx-4 -mt-4 mb-3">
              <Image
                src={dish.imageUrl}
                alt={dish.name}
                fill
                className="object-cover"
                sizes="33vw"
              />
            </div>
            <h3 className="font-heading font-bold">{dish.name}</h3>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-primary font-bold">
                {formatCurrency(Number(dish.price))}
              </span>
              <span className="text-muted text-xs">
                (cost: {formatCurrency(Number(dish.costPrice))})
              </span>
            </div>
            <div className="flex flex-wrap gap-1 mt-2">
              {dish.tags.map((tag) => (
                <TagBadge key={tag} tag={tag} />
              ))}
              <Badge variant={dish.available ? "success" : "danger"}>
                {dish.available ? "Available" : "Unavailable"}
              </Badge>
            </div>
            <Link href={`/admin/menu/${dish.id}/edit`}>
              <Button variant="outline" size="sm" className="mt-3 w-full">
                Edit
              </Button>
            </Link>
          </Card>
        ))}
      </div>
    </div>
  );
}
```

Create `app/(admin)/menu/new/page.tsx`:
```tsx
"use client";

import { useRouter } from "next/navigation";
import { DishForm } from "@/components/admin/dish-form";

export default function NewDishPage() {
  const router = useRouter();

  async function handleSubmit(data: any) {
    const res = await fetch("/api/admin/dishes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Failed to create dish");
    router.push("/admin/menu");
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="font-heading font-bold text-3xl mb-8">Add New Dish</h1>
      <DishForm onSubmit={handleSubmit} />
    </div>
  );
}
```

Create `app/(admin)/config/page.tsx`:
```tsx
"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import toast from "react-hot-toast";

export default function ConfigPage() {
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/config")
      .then((r) => r.json())
      .then(setConfig)
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);

    const form = new FormData(e.currentTarget);
    const data = {
      businessName: form.get("businessName"),
      openTime: form.get("openTime"),
      closeTime: form.get("closeTime"),
      gcashNumber: form.get("gcashNumber"),
      maintenanceMode: form.get("maintenanceMode") === "on",
      announcementText: form.get("announcementText"),
      announcementActive: form.get("announcementActive") === "on",
    };

    try {
      const res = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error();
      toast.success("Settings saved!");
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-muted">Loading...</p>;

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="font-heading font-bold text-3xl mb-8">
        Business Settings
      </h1>
      <form onSubmit={handleSubmit}>
        <Card className="p-6 space-y-4">
          <Input
            label="Business Name"
            name="businessName"
            defaultValue={config?.businessName}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Open Time"
              name="openTime"
              type="time"
              defaultValue={config?.openTime}
            />
            <Input
              label="Close Time"
              name="closeTime"
              type="time"
              defaultValue={config?.closeTime}
            />
          </div>
          <Input
            label="GCash Number"
            name="gcashNumber"
            defaultValue={config?.gcashNumber}
          />
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              name="maintenanceMode"
              id="maintenanceMode"
              defaultChecked={config?.maintenanceMode}
            />
            <label htmlFor="maintenanceMode" className="text-sm">
              Maintenance Mode (blocks all customer access)
            </label>
          </div>
          <Input
            label="Announcement Text"
            name="announcementText"
            defaultValue={config?.announcementText}
            placeholder="e.g., New dish alert! Try our Kare-Kare Bowl"
          />
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              name="announcementActive"
              id="announcementActive"
              defaultChecked={config?.announcementActive}
            />
            <label htmlFor="announcementActive" className="text-sm">
              Show announcement banner
            </label>
          </div>
          <Button type="submit" loading={saving} className="w-full">
            Save Settings
          </Button>
        </Card>
      </form>
    </div>
  );
}
```

- [ ] **Step 7: Create admin API routes**

Create `app/api/admin/dishes/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { createDish } from "@/modules/menu/dishes";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const data = await request.json();

  try {
    const dish = await createDish(data);
    return NextResponse.json(dish, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message ?? "Failed to create dish" },
      { status: 500 },
    );
  }
}
```

Create `app/api/admin/config/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const config = await prisma.businessConfig.findFirst();
  return NextResponse.json(config);
}

export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const data = await request.json();

  const config = await prisma.businessConfig.updateMany({
    data,
  });

  return NextResponse.json(config);
}
```

- [ ] **Step 8: Commit**

```bash
git add app/(admin)/ components/admin/ components/layouts/admin-sidebar.tsx app/api/admin/
git commit -m "feat: admin dashboard with orders, menu management, QR scanner, and config"
```

---

## Task 14: Auth Pages (Login & Register)

**Files:**
- Create: `app/(auth)/layout.tsx`
- Create: `app/(auth)/login/page.tsx`
- Create: `app/(auth)/register/page.tsx`

- [ ] **Step 1: Create auth layout**

Create `app/(auth)/layout.tsx`:
```tsx
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-dark-base via-dark-base to-primary/20 p-4">
      {children}
    </div>
  );
}
```

- [ ] **Step 2: Create login page**

Create `app/(auth)/login/page.tsx`:
```tsx
"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import Link from "next/link";
import toast from "react-hot-toast";

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleCredentials(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    const form = new FormData(e.currentTarget);

    const result = await signIn("credentials", {
      email: form.get("email"),
      password: form.get("password"),
      redirect: false,
    });

    if (result?.error) {
      toast.error("Invalid email or password");
      setLoading(false);
    } else {
      router.push("/dashboard");
    }
  }

  return (
    <Card className="w-full max-w-md p-8">
      <div className="text-center mb-8">
        <h1 className="font-heading font-extrabold text-3xl bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
          🔥 Roaster Tan
        </h1>
        <p className="text-muted mt-2">Welcome back!</p>
      </div>

      <Button
        variant="outline"
        className="w-full mb-6"
        onClick={() => signIn("google", { callbackUrl: "/dashboard" })}
      >
        Continue with Google
      </Button>

      <div className="relative mb-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-surface px-2 text-muted">or</span>
        </div>
      </div>

      <form onSubmit={handleCredentials} className="space-y-4">
        <Input
          label="Email"
          name="email"
          type="email"
          required
          placeholder="your@email.com"
        />
        <Input
          label="Password"
          name="password"
          type="password"
          required
          placeholder="••••••••"
        />
        <Button type="submit" className="w-full" loading={loading}>
          Sign In
        </Button>
      </form>

      <p className="text-center text-sm text-muted mt-6">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="text-primary font-semibold">
          Sign Up
        </Link>
      </p>
    </Card>
  );
}
```

- [ ] **Step 3: Create register page**

Create `app/(auth)/register/page.tsx`:
```tsx
"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import Link from "next/link";
import toast from "react-hot-toast";

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    const form = new FormData(e.currentTarget);
    const name = form.get("name") as string;
    const email = form.get("email") as string;
    const password = form.get("password") as string;

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error);
      }

      // Auto sign in after registration
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.ok) {
        toast.success("Welcome to Roaster Tan! 🔥");
        router.push("/dashboard");
      }
    } catch (error: any) {
      toast.error(error.message ?? "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md p-8">
      <div className="text-center mb-8">
        <h1 className="font-heading font-extrabold text-3xl bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
          🔥 Roaster Tan
        </h1>
        <p className="text-muted mt-2">Create your account</p>
      </div>

      <Button
        variant="outline"
        className="w-full mb-6"
        onClick={() => signIn("google", { callbackUrl: "/dashboard" })}
      >
        Sign up with Google
      </Button>

      <div className="relative mb-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-surface px-2 text-muted">or</span>
        </div>
      </div>

      <form onSubmit={handleRegister} className="space-y-4">
        <Input
          label="Name"
          name="name"
          required
          placeholder="Your name"
        />
        <Input
          label="Email"
          name="email"
          type="email"
          required
          placeholder="your@email.com"
        />
        <Input
          label="Password"
          name="password"
          type="password"
          required
          minLength={6}
          placeholder="At least 6 characters"
        />
        <Button type="submit" className="w-full" loading={loading}>
          Create Account
        </Button>
      </form>

      <p className="text-center text-sm text-muted mt-6">
        Already have an account?{" "}
        <Link href="/login" className="text-primary font-semibold">
          Sign In
        </Link>
      </p>
    </Card>
  );
}
```

- [ ] **Step 4: Create registration API route**

Create `app/api/auth/register/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createHash } from "crypto";

function hashPassword(password: string): string {
  return createHash("sha256").update(password).digest("hex");
}

export async function POST(request: NextRequest) {
  const { name, email, password } = await request.json();

  if (!name || !email || !password) {
    return NextResponse.json(
      { error: "Name, email, and password are required" },
      { status: 400 },
    );
  }

  if (password.length < 6) {
    return NextResponse.json(
      { error: "Password must be at least 6 characters" },
      { status: 400 },
    );
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: "An account with this email already exists" },
      { status: 409 },
    );
  }

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: hashPassword(password),
      authType: "EMAIL",
    },
  });

  return NextResponse.json(
    { id: user.id, name: user.name, email: user.email },
    { status: 201 },
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add app/(auth)/ app/api/auth/register/
git commit -m "feat: login and register pages with Google OAuth and credentials"
```

---

## Task 15: Customer Profile Page

**Files:**
- Create: `app/(customer)/profile/page.tsx`

- [ ] **Step 1: Create profile page with photo upload**

Create `app/(customer)/profile/page.tsx`:
```tsx
"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import toast from "react-hot-toast";

export default function ProfilePage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/user/profile")
      .then((r) => r.json())
      .then(setUser)
      .finally(() => setLoading(false));
  }, []);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const presignRes = await fetch("/api/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filename: file.name,
        contentType: file.type,
        size: file.size,
        folder: "profiles",
      }),
    });

    if (!presignRes.ok) {
      toast.error("Upload failed");
      return;
    }

    const { uploadUrl, publicUrl } = await presignRes.json();
    await fetch(uploadUrl, {
      method: "PUT",
      body: file,
      headers: { "Content-Type": file.type },
    });

    // Update profile with new avatar URL
    await fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avatarUrl: publicUrl }),
    });

    setUser((prev: any) => ({ ...prev, avatarUrl: publicUrl }));
    toast.success("Profile photo updated!");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);

    const form = new FormData(e.currentTarget);

    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          phone: form.get("phone"),
        }),
      });

      if (!res.ok) throw new Error();
      toast.success("Profile updated!");
    } catch {
      toast.error("Failed to update profile");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-muted">Loading...</p>;

  return (
    <div className="max-w-md mx-auto">
      <h1 className="font-heading font-bold text-3xl mb-8">My Profile</h1>

      <Card className="p-6">
        <div className="flex flex-col items-center mb-6">
          <Avatar
            name={user?.name ?? "User"}
            src={user?.avatarUrl}
            size="lg"
          />
          <label className="mt-3 text-sm text-primary cursor-pointer font-semibold">
            Change Photo
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
          </label>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Name"
            name="name"
            defaultValue={user?.name}
            required
          />
          <Input
            label="Email"
            value={user?.email}
            disabled
          />
          <Input
            label="Phone"
            name="phone"
            defaultValue={user?.phone}
            placeholder="09XX XXX XXXX"
          />
          <Button type="submit" className="w-full" loading={saving}>
            Save Changes
          </Button>
        </form>
      </Card>
    </div>
  );
}
```

- [ ] **Step 2: Create user profile API route**

Create `app/api/user/profile/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      avatarUrl: true,
      darkMode: true,
      referralCode: true,
    },
  });

  return NextResponse.json(user);
}

export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await request.json();
  const allowedFields = ["name", "phone", "avatarUrl", "darkMode"];
  const updateData: Record<string, any> = {};

  for (const key of allowedFields) {
    if (key in data) updateData[key] = data[key];
  }

  const user = await prisma.user.update({
    where: { id: session.user.id },
    data: updateData,
  });

  return NextResponse.json(user);
}
```

- [ ] **Step 3: Commit**

```bash
git add app/(customer)/profile/ app/api/user/
git commit -m "feat: customer profile page with photo upload"
```

---

## Task 16: Run All Tests & Final Verification

- [ ] **Step 1: Run all tests**

```bash
npx vitest run
```

Expected: All tests pass (auth helpers, upload validation, business config, menu schedule, cart logic, order validation, payment verification).

- [ ] **Step 2: Run linter**

```bash
npm run lint
```

Expected: No errors. Fix any warnings.

- [ ] **Step 3: Run build**

```bash
npm run build
```

Expected: Build succeeds. Fix any type errors.

- [ ] **Step 4: Manual smoke test**

```bash
npm run dev
```

Verify:
1. Landing page loads with hero + today's menu at `/`
2. Public menu page loads at `/menu`
3. Login page at `/login` renders with Google + credentials form
4. Register page at `/register` works
5. Maintenance page at `/maintenance` renders
6. Admin pages are accessible after login as admin

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "feat: Phase 1 complete — core platform with auth, ordering, payments, and admin"
```

---

## Summary

**16 tasks** covering the complete Phase 1 Core Platform:

| # | Task | What it builds |
|---|------|---------------|
| 1 | Project Setup | Dependencies, utils, constants, vitest config |
| 2 | Database Schema | Prisma schema (10 models), migration, seed |
| 3 | Auth Module | NextAuth.js, Google OAuth, credentials, proxy.ts |
| 4 | Storage Module | R2 client, presigned uploads, validation |
| 5 | Theme & UI | Filipino Street Food theme, 8 UI primitives, dark mode |
| 6 | Business Config | Config module, maintenance mode, announcement banner |
| 7 | Pusher Module | Real-time server/client, channel auth |
| 8 | Menu Module | Dishes CRUD, schedule, public menu page, SEO |
| 9 | Cart System | Cart logic, localStorage persistence, drawer UI |
| 10 | Orders & Payment | Order creation, validation, payment state machine, API routes |
| 11 | Checkout Page | GCash QR, screenshot upload, Cash on Pickup flow |
| 12 | Customer Dashboard | Order list, order detail with real-time tracking, QR code display |
| 13 | Admin Dashboard | Order management, menu CRUD, QR scanner, config, sidebar |
| 14 | Auth Pages | Login + register with Google OAuth and credentials |
| 15 | Profile Page | Customer profile with photo upload |
| 16 | Final Verification | Tests, lint, build, smoke test |
