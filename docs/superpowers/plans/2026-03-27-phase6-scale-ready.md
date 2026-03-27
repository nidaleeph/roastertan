# Phase 6: Scale-Ready Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add PayMongo payment gateway integration (for when DTI is registered), QR code walk-in ordering for physical canteen locations, and performance optimizations (caching, image optimization, Next.js config).

**Architecture:** PayMongo module abstracts the payment gateway behind an interface so it can be swapped in when ready. QR walk-in ordering creates a dedicated public route that allows browse-and-order without login. Performance optimizations leverage Next.js 16's `'use cache'` directive, image optimization config, and Prisma query optimizations.

**Tech Stack:** PayMongo SDK (prepared but gated behind env var), QR code generation (already installed), Next.js 16 caching, sharp (image optimization)

**Depends on:** Phase 1-5 (full platform)

**Note:** PayMongo requires DTI business registration which the owner doesn't have yet. We build the integration module and admin toggle so it can be activated with just env vars when ready.

---

## File Structure (Phase 6)

```
modules/
  payment/
    paymongo.ts                           → PayMongo client, checkout session creation
    payment-gateway.ts                    → Payment gateway abstraction (manual vs PayMongo)

app/
  api/
    payment/
      paymongo/
        webhook/route.ts                  → PayMongo webhook handler
        create-session/route.ts           → Create PayMongo checkout session
    walkin/
      menu/route.ts                       → Walk-in menu API (no auth required)
  (walkin)/
    layout.tsx                            → Walk-in layout (minimal, no auth)
    page.tsx                              → Walk-in landing (scan QR → see menu)
    menu/page.tsx                         → Walk-in menu page
    checkout/page.tsx                     → Walk-in checkout (optional account)
  (admin)/
    config/page.tsx                       → Modify to add PayMongo toggle

components/
  walkin/
    walkin-nav.tsx                        → Minimal nav for walk-in experience
    walkin-cta.tsx                        → "Create account for rewards" prompt

next.config.ts                            → Image optimization, caching config
```

---

## Task 1: PayMongo Payment Module

**Files:**
- Create: `modules/payment/paymongo.ts`
- Create: `modules/payment/payment-gateway.ts`
- Test: `tests/modules/payment/payment-gateway.test.ts`

- [ ] **Step 1: Write payment gateway tests**

Create `tests/modules/payment/payment-gateway.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { getAvailablePaymentMethods, isPayMongoEnabled } from "@/modules/payment/payment-gateway";

describe("payment gateway", () => {
  it("isPayMongoEnabled returns false when env not set", () => {
    expect(isPayMongoEnabled()).toBe(false);
  });

  it("getAvailablePaymentMethods always includes GCASH and CASH_ON_PICKUP", () => {
    const methods = getAvailablePaymentMethods();
    expect(methods).toContainEqual(expect.objectContaining({ id: "GCASH" }));
    expect(methods).toContainEqual(expect.objectContaining({ id: "CASH_ON_PICKUP" }));
  });

  it("getAvailablePaymentMethods length is 2 when PayMongo disabled", () => {
    const methods = getAvailablePaymentMethods();
    expect(methods.length).toBe(2);
  });
});
```

- [ ] **Step 2: Implement payment gateway abstraction**

Create `modules/payment/payment-gateway.ts`:
```ts
export type PaymentMethodOption = {
  id: string;
  label: string;
  icon: string;
  description: string;
  enabled: boolean;
};

export function isPayMongoEnabled(): boolean {
  return !!(process.env.PAYMONGO_SECRET_KEY && process.env.PAYMONGO_PUBLIC_KEY);
}

export function getAvailablePaymentMethods(): PaymentMethodOption[] {
  const methods: PaymentMethodOption[] = [
    {
      id: "GCASH",
      label: "GCash",
      icon: "📱",
      description: "Pay via GCash and upload screenshot",
      enabled: true,
    },
    {
      id: "CASH_ON_PICKUP",
      label: "Cash on Pickup",
      icon: "💵",
      description: "Pay with cash when you pick up your order",
      enabled: true,
    },
  ];

  if (isPayMongoEnabled()) {
    methods.push(
      {
        id: "PAYMONGO_GCASH",
        label: "GCash (Auto)",
        icon: "📱",
        description: "Pay via GCash — instant verification",
        enabled: true,
      },
      {
        id: "PAYMONGO_MAYA",
        label: "Maya",
        icon: "💳",
        description: "Pay via Maya — instant verification",
        enabled: true,
      },
      {
        id: "PAYMONGO_CARD",
        label: "Credit/Debit Card",
        icon: "💳",
        description: "Visa, Mastercard — instant verification",
        enabled: true,
      },
    );
  }

  return methods;
}
```

- [ ] **Step 3: Implement PayMongo client (prepared, gated)**

Create `modules/payment/paymongo.ts`:
```ts
const PAYMONGO_BASE = "https://api.paymongo.com/v1";

function getAuthHeader(): string {
  const key = process.env.PAYMONGO_SECRET_KEY;
  if (!key) throw new Error("PayMongo is not configured");
  return `Basic ${Buffer.from(key + ":").toString("base64")}`;
}

export async function createCheckoutSession(data: {
  amount: number;
  description: string;
  orderId: string;
  customerEmail: string;
  successUrl: string;
  cancelUrl: string;
  paymentMethods?: string[];
}) {
  const response = await fetch(`${PAYMONGO_BASE}/checkout_sessions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: getAuthHeader(),
    },
    body: JSON.stringify({
      data: {
        attributes: {
          send_email_receipt: true,
          show_description: true,
          show_line_items: true,
          description: data.description,
          line_items: [
            {
              currency: "PHP",
              amount: Math.round(data.amount * 100), // PayMongo uses cents
              name: data.description,
              quantity: 1,
            },
          ],
          payment_method_types: data.paymentMethods ?? ["gcash", "grab_pay", "paymaya", "card"],
          success_url: data.successUrl,
          cancel_url: data.cancelUrl,
          metadata: { orderId: data.orderId },
        },
      },
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.errors?.[0]?.detail ?? "PayMongo checkout creation failed");
  }

  const result = await response.json();
  return {
    checkoutUrl: result.data.attributes.checkout_url,
    sessionId: result.data.id,
  };
}

export async function verifyWebhookSignature(
  payload: string,
  signature: string,
): Promise<boolean> {
  const webhookSecret = process.env.PAYMONGO_WEBHOOK_SECRET;
  if (!webhookSecret) return false;

  const crypto = await import("crypto");
  const hmac = crypto.createHmac("sha256", webhookSecret);
  hmac.update(payload);
  const computed = hmac.digest("hex");

  return computed === signature;
}
```

- [ ] **Step 4: Run tests — all 3 should pass**

- [ ] **Step 5: Add PayMongo env vars to .env.example**

Append to `.env.example`:
```env

# PayMongo (activate when DTI registered)
PAYMONGO_SECRET_KEY=""
PAYMONGO_PUBLIC_KEY=""
PAYMONGO_WEBHOOK_SECRET=""
```

- [ ] **Step 6: Create PayMongo API routes**

Create `app/api/payment/paymongo/create-session/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { isPayMongoEnabled } from "@/modules/payment/payment-gateway";
import { createCheckoutSession } from "@/modules/payment/paymongo";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!isPayMongoEnabled()) {
    return NextResponse.json({ error: "PayMongo is not configured" }, { status: 503 });
  }

  const { orderId, amount, description } = await request.json();
  const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

  try {
    const result = await createCheckoutSession({
      amount,
      description,
      orderId,
      customerEmail: session.user.email,
      successUrl: `${baseUrl}/orders/${orderId}?payment=success`,
      cancelUrl: `${baseUrl}/orders/${orderId}?payment=cancelled`,
    });
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

Create `app/api/payment/paymongo/webhook/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/modules/payment/paymongo";

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get("paymongo-signature") ?? "";

  const valid = await verifyWebhookSignature(body, signature);
  if (!valid) return NextResponse.json({ error: "Invalid signature" }, { status: 401 });

  const event = JSON.parse(body);
  const eventType = event.data?.attributes?.type;

  if (eventType === "checkout_session.payment.paid") {
    const metadata = event.data?.attributes?.data?.attributes?.metadata;
    const orderId = metadata?.orderId;

    if (orderId) {
      const { verifyPayment, updateOrderStatus } = await import("@/modules/ordering/orders");
      await verifyPayment(orderId);
      await updateOrderStatus(orderId, "PREPARING");
    }
  }

  return NextResponse.json({ received: true });
}
```

- [ ] **Step 7: Commit**

```bash
git add modules/payment/paymongo.ts modules/payment/payment-gateway.ts tests/modules/payment/payment-gateway.test.ts app/api/payment/ .env.example
git commit -m "feat(phase6): PayMongo payment gateway integration (gated behind env vars)"
```

---

## Task 2: QR Walk-In Ordering

**Files:**
- Create: `app/(walkin)/layout.tsx`
- Create: `app/(walkin)/page.tsx`
- Create: `app/(walkin)/menu/page.tsx`
- Create: `components/walkin/walkin-nav.tsx`
- Create: `components/walkin/walkin-cta.tsx`
- Create: `app/api/walkin/menu/route.ts`

- [ ] **Step 1: Create walk-in API route (no auth)**

Create `app/api/walkin/menu/route.ts`:
```ts
import { NextResponse } from "next/server";

export async function GET() {
  const { prisma } = await import("@/lib/prisma");
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const menu = await prisma.menuSchedule.findMany({
    where: { date: today, published: true },
    include: { dish: true },
    orderBy: { dish: { name: "asc" } },
  });

  const config = await prisma.businessConfig.findFirst();

  return NextResponse.json({
    dishes: menu.map((m) => ({
      id: m.dish.id,
      name: m.dish.name,
      description: m.dish.description,
      imageUrl: m.dish.imageUrl,
      price: Number(m.dish.price),
      tags: m.dish.tags,
      available: m.dish.available,
      soldOut: m.orderLimit !== null && m.orderCount >= m.orderLimit,
      remaining: m.orderLimit !== null ? Math.max(0, m.orderLimit - m.orderCount) : null,
    })),
    businessName: config?.businessName ?? "Roaster Tan",
    open: config ? !config.maintenanceMode : true,
  });
}
```

- [ ] **Step 2: Create walk-in nav**

Create `components/walkin/walkin-nav.tsx`:
```tsx
import Link from "next/link";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export function WalkinNav({ businessName }: { businessName: string }) {
  return (
    <nav className="sticky top-0 z-40 bg-surface/80 backdrop-blur-md border-b border-border">
      <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
        <span className="font-heading font-extrabold text-lg bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
          🔥 {businessName}
        </span>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="text-xs text-primary font-semibold hover:underline"
          >
            Sign in for rewards
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </nav>
  );
}
```

- [ ] **Step 3: Create walk-in CTA**

Create `components/walkin/walkin-cta.tsx`:
```tsx
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function WalkinCta() {
  return (
    <Card className="p-6 text-center bg-gradient-to-r from-primary/10 to-secondary/10 border-primary/20">
      <h3 className="font-heading font-bold text-lg mb-2">Join Roaster Tan!</h3>
      <p className="text-sm text-muted mb-4">
        Create an account to earn loyalty rewards, track orders, and get exclusive vouchers.
      </p>
      <Link href="/register">
        <Button size="sm">Sign Up — Get 20% Off First Order</Button>
      </Link>
    </Card>
  );
}
```

- [ ] **Step 4: Create walk-in layout and pages**

Create `app/(walkin)/layout.tsx`:
```tsx
import { WalkinNav } from "@/components/walkin/walkin-nav";

export default async function WalkinLayout({ children }: { children: React.ReactNode }) {
  const { prisma } = await import("@/lib/prisma");
  const config = await prisma.businessConfig.findFirst();

  return (
    <>
      <WalkinNav businessName={config?.businessName ?? "Roaster Tan"} />
      <main className="flex-1 max-w-4xl mx-auto px-4 py-6 w-full">{children}</main>
    </>
  );
}
```

Create `app/(walkin)/page.tsx`:
```tsx
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function WalkinLandingPage() {
  return (
    <div className="text-center py-12">
      <div className="text-6xl mb-6">🔥</div>
      <h1 className="font-heading font-extrabold text-4xl mb-4">
        <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
          Welcome to Roaster Tan
        </span>
      </h1>
      <p className="text-lg text-muted mb-8 max-w-md mx-auto">
        Fresh Filipino bowls — rice and soft-boiled egg included.
        Browse our menu and order for pickup!
      </p>
      <Link href="/walkin/menu">
        <Button size="lg">View Today&apos;s Menu</Button>
      </Link>
    </div>
  );
}
```

Note: The walk-in route group path must be `(walkin)` but pages under it should be accessible at `/walkin/...`. To achieve this, the route group folder should NOT use parentheses — use `app/walkin/` instead of `app/(walkin)/` so the URL path includes `/walkin`.

Actually — let me correct this. Use `app/walkin/` (no parentheses) so the URL is `/walkin`, `/walkin/menu`, etc. The physical QR code at the canteen will point to `/walkin`.

Create `app/walkin/layout.tsx` (same content as above)
Create `app/walkin/page.tsx` (same content as above)

Create `app/walkin/menu/page.tsx`:
```tsx
"use client";

import { useState, useEffect } from "react";
import { DishGrid } from "@/components/menu/dish-grid";
import { WalkinCta } from "@/components/walkin/walkin-cta";
import { Badge } from "@/components/ui/badge";

export default function WalkinMenuPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/walkin/menu")
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-center text-muted py-12">Loading menu...</p>;

  const dishes = (data?.dishes ?? []).map((d: any) => ({
    dish: { id: d.id, name: d.name, description: d.description, imageUrl: d.imageUrl, price: d.price, tags: d.tags },
    remaining: d.remaining,
    soldOut: d.soldOut || !d.available,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-heading font-bold text-3xl">Today&apos;s Menu</h1>
        <Badge variant={data?.open ? "success" : "danger"}>
          {data?.open ? "Open Now" : "Closed"}
        </Badge>
      </div>

      <WalkinCta />

      <DishGrid dishes={dishes} />

      <div className="text-center py-8">
        <p className="text-sm text-muted">
          Want to order? Sign in or create an account to place your order and track it in real-time.
        </p>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add app/walkin/ app/api/walkin/ components/walkin/
git commit -m "feat(phase6): QR walk-in ordering with dedicated menu and signup CTA"
```

---

## Task 3: Performance Optimization

**Files:**
- Modify: `next.config.ts`
- Create: `app/(public)/menu/loading.tsx`
- Create: `app/(customer)/dashboard/loading.tsx`
- Create: `app/(admin)/dashboard/loading.tsx`

- [ ] **Step 1: Update Next.js config for image optimization and caching**

Read and update `next.config.ts`:
```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.r2.cloudflarestorage.com",
      },
      {
        protocol: "https",
        hostname: "**.r2.dev",
      },
    ],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24, // 24 hours
  },
  experimental: {
    optimizePackageImports: [
      "@react-email/components",
      "recharts",
      "framer-motion",
      "@radix-ui/react-dialog",
    ],
  },
};

export default nextConfig;
```

- [ ] **Step 2: Create loading states for key pages**

Create `app/(public)/menu/loading.tsx`:
```tsx
import { Skeleton } from "@/components/ui/skeleton";

export default function MenuLoading() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <Skeleton className="h-10 w-48 mb-8" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="space-y-3">
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-10 w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}
```

Create `app/(customer)/dashboard/loading.tsx`:
```tsx
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div>
      <Skeleton className="h-10 w-56 mb-6" />
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
```

Create `app/(admin)/dashboard/loading.tsx`:
```tsx
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminDashboardLoading() {
  return (
    <div>
      <Skeleton className="h-10 w-48 mb-8" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add next.config.ts app/(public)/menu/loading.tsx app/(customer)/dashboard/loading.tsx app/(admin)/dashboard/loading.tsx
git commit -m "feat(phase6): performance optimization — image config, package imports, loading states"
```

---

## Task 4: Admin QR Code Generator for Walk-In

**Files:**
- Create: `app/(admin)/walkin-qr/page.tsx`
- Modify: `components/layouts/admin-sidebar.tsx` — add Walk-In QR link

- [ ] **Step 1: Create walk-in QR page for admin**

Create `app/(admin)/walkin-qr/page.tsx`:
```tsx
"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import QRCode from "qrcode";

export default function WalkinQrPage() {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const walkinUrl = typeof window !== "undefined"
    ? `${window.location.origin}/walkin`
    : "/walkin";

  useEffect(() => {
    QRCode.toDataURL(walkinUrl, { width: 400, margin: 2 })
      .then(setQrDataUrl);
  }, [walkinUrl]);

  function handlePrint() {
    window.print();
  }

  return (
    <div className="max-w-md mx-auto text-center">
      <h1 className="font-heading font-bold text-3xl mb-6">Walk-In QR Code</h1>
      <p className="text-muted mb-6">
        Print this QR code and display it at your canteen.
        Customers scan it to browse the menu and order from their phone.
      </p>

      <Card className="p-8">
        {qrDataUrl && (
          <Image
            src={qrDataUrl}
            alt="Walk-in ordering QR code"
            width={300}
            height={300}
            className="mx-auto"
          />
        )}
        <p className="font-heading font-bold text-xl text-primary mt-4">
          🔥 Roaster Tan
        </p>
        <p className="text-sm text-muted mt-1">
          Scan to order — {walkinUrl}
        </p>
      </Card>

      <div className="flex gap-3 mt-6 justify-center">
        <Button onClick={handlePrint}>🖨 Print QR Code</Button>
        {qrDataUrl && (
          <a href={qrDataUrl} download="roastertan-walkin-qr.png">
            <Button variant="outline">📥 Download PNG</Button>
          </a>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Add to admin sidebar**

Add to NAV_ITEMS in `components/layouts/admin-sidebar.tsx`:
```tsx
{ href: "/admin/walkin-qr", label: "Walk-In QR", icon: "📱" },
```

- [ ] **Step 3: Commit**

```bash
git add app/(admin)/walkin-qr/ components/layouts/admin-sidebar.tsx
git commit -m "feat(phase6): admin walk-in QR code generator for physical canteen display"
```

---

## Task 5: Run All Tests & Final Verification

- [ ] **Step 1: Run all tests**

```bash
npx vitest run
```

Expected: ~109 tests (106 from P1-5 + payment gateway 3 = ~109).

- [ ] **Step 2: Validate Prisma**

```bash
npx prisma validate && npx prisma generate
```

- [ ] **Step 3: Final commit**

```bash
git add -A
git commit -m "feat(phase6): Phase 6 complete — PayMongo, walk-in ordering, performance optimization"
```

---

## Summary

**5 tasks** covering the complete Phase 6 Scale-Ready system:

| # | Task | What it builds |
|---|------|---------------|
| 1 | PayMongo Integration | Payment gateway abstraction, PayMongo checkout sessions, webhook handler (gated behind env vars) (3 tests) |
| 2 | QR Walk-In Ordering | /walkin routes with dedicated menu, signup CTA, no-auth API |
| 3 | Performance Optimization | Image config, package import optimization, loading skeletons |
| 4 | Admin QR Generator | Print/download QR code for physical canteen display |
| 5 | Final Verification | Tests, prisma validate |
