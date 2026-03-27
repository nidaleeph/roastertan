# Phase 2: Communication & Email Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a complete email system (custom React Email templates + SendGrid SMTP + Inngest queue), centralized Email Hub admin dashboard with rules/holds/blocking, real-time customer support chat via Pusher, web push notifications, and an in-app notification center.

**Architecture:** Builds on Phase 1's modular monolith. New modules: `modules/email/` (templates, rules engine, send logic), `modules/chat/` (conversations, messages), `modules/notifications/` (extend with web push + in-app). Inngest handles all background jobs — email sending, notification dispatch. All emails flow through the rules engine before sending.

**Tech Stack:** React Email, SendGrid (SMTP), Inngest, Pusher (already installed), Web Push API + Service Worker

**Depends on Phase 1:** Auth module, Pusher module, Prisma schema, admin dashboard layout, UI primitives

**Note on email templates:** The spec lists 9 templates total. Phase 2 builds 5 (registration, verification, order confirmation, order ready, order cancelled). The remaining 4 (review request, promo notification, referral invite, loyalty milestone) will be created in Phase 3-4 when their triggering features are built — creating them now would be dead code with no event triggers.

---

## File Structure (Phase 2)

```
# New files only — Phase 1 files not repeated

prisma/
  schema.prisma                           → Add 5 new models (EmailLog, EmailRule, Conversation, ChatMessage, Notification)

modules/
  email/
    templates/
      base-layout.tsx                     → Shared email layout (header, footer, branding)
      registration-welcome.tsx            → Welcome email on signup
      email-verification.tsx              → Email verification link
      order-confirmation.tsx              → Order placed + invoice
      order-ready.tsx                     → Order ready for pickup
      order-cancelled.tsx                 → Order cancelled/refunded
    rules.ts                              → Email rules engine (check block/hold rules)
    send.ts                               → Send email via SendGrid SMTP + log to DB
    templates.ts                          → Template registry (name → component + subject)
  chat/
    conversations.ts                      → Conversation CRUD, unread counts
    messages.ts                           → Message CRUD, real-time via Pusher
  notifications/
    web-push.ts                           → Web Push subscription management + send
    in-app.ts                             → In-app notification CRUD
    service-worker.ts                     → Service worker registration helper

app/
  api/
    inngest/route.ts                      → Inngest serve endpoint
    email/
      send/route.ts                       → Trigger email send (admin)
      rules/route.ts                      → CRUD email rules (admin)
      logs/route.ts                       → Get email logs (admin)
      release/route.ts                    → Release held emails (admin)
    chat/
      conversations/route.ts              → List/create conversations
      conversations/[id]/messages/route.ts → Get/send messages
    notifications/
      route.ts                            → Get/mark-read notifications
      subscribe/route.ts                  → Save web push subscription
  (admin)/
    email/
      page.tsx                            → Email Hub dashboard (logs, stats)
      rules/page.tsx                      → Email rules management
      templates/page.tsx                  → Email template preview
    chat/page.tsx                         → Admin chat dashboard (all conversations)
  (customer)/
    chat/page.tsx                         → Customer chat page

components/
  email/
    email-log-table.tsx                   → Email log table with filters
    email-rule-form.tsx                   → Create/edit email rule
    email-stats.tsx                       → Email hub stats cards
  chat/
    chat-window.tsx                       → Chat messages window
    chat-input.tsx                        → Chat message input
    chat-sidebar.tsx                      → Admin conversation list
    chat-bubble.tsx                       → Single message bubble
  notifications/
    notification-bell.tsx                 → Bell icon with unread count
    notification-dropdown.tsx             → Dropdown list of notifications
    notification-item.tsx                 → Single notification row
    push-permission.tsx                   → Web push permission request

emails/                                   → React Email template components (renderable)
  base-layout.tsx
  registration-welcome.tsx
  email-verification.tsx
  order-confirmation.tsx
  order-ready.tsx
  order-cancelled.tsx

inngest/
  client.ts                               → Inngest client instance
  functions/
    send-email.ts                         → Email send function (rules check + send)
    order-events.ts                       → Handle order.created, order.ready, order.cancelled
    notification-events.ts                → Create in-app notifications on events

public/
  sw.js                                   → Service worker for web push
```

---

## Task 1: Install Phase 2 Dependencies

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Install production dependencies**

```bash
npm install inngest @react-email/components react-email nodemailer
```

- [ ] **Step 2: Install dev dependencies**

```bash
npm install -D @types/nodemailer
```

- [ ] **Step 3: Add email preview script**

Add to `package.json` scripts:
```json
{
  "scripts": {
    "email:preview": "email dev --dir emails"
  }
}
```

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json
git commit -m "feat(phase2): install email, inngest, and notification dependencies"
```

---

## Task 2: Database Schema — Add Phase 2 Models

**Files:**
- Modify: `prisma/schema.prisma`

- [ ] **Step 1: Add new enums and models to schema**

Append to `prisma/schema.prisma` after the existing models:

```prisma
enum EmailStatus {
  QUEUED
  HELD
  SENT
  FAILED
  BLOCKED
}

enum EmailRuleType {
  BLOCK_EMAIL
  BLOCK_CATEGORY
  HOLD_ALL
  HOLD_USER
}

enum NotificationType {
  ORDER
  PROMO
  CHAT
  SYSTEM
}

model EmailLog {
  id           String      @id @default(cuid())
  toEmail      String
  toUserId     String?
  templateName String
  subject      String
  status       EmailStatus @default(QUEUED)
  category     String
  sentAt       DateTime?
  error        String?
  createdAt    DateTime    @default(now())

  toUser User? @relation("emailLogs", fields: [toUserId], references: [id])
}

model EmailRule {
  id             String        @id @default(cuid())
  type           EmailRuleType
  targetEmail    String?
  targetUserId   String?
  targetCategory String?
  active         Boolean       @default(true)
  createdAt      DateTime      @default(now())

  targetUser User? @relation("emailRules", fields: [targetUserId], references: [id])
}

model Conversation {
  id              String   @id @default(cuid())
  customerId      String
  lastMessageAt   DateTime @default(now())
  unreadByAdmin   Int      @default(0)
  unreadByCustomer Int     @default(0)
  createdAt       DateTime @default(now())

  customer User          @relation("conversations", fields: [customerId], references: [id])
  messages ChatMessage[]
}

model ChatMessage {
  id             String   @id @default(cuid())
  conversationId String
  senderId       String
  text           String
  read           Boolean  @default(false)
  createdAt      DateTime @default(now())

  conversation Conversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  sender       User         @relation("chatMessages", fields: [senderId], references: [id])
}

model Notification {
  id        String           @id @default(cuid())
  userId    String
  type      NotificationType
  title     String
  message   String
  read      Boolean          @default(false)
  link      String?
  createdAt DateTime         @default(now())

  user User @relation("notifications", fields: [userId], references: [id])
}

model PushSubscription {
  id        String   @id @default(cuid())
  userId    String
  endpoint  String   @unique
  p256dh    String
  auth      String
  createdAt DateTime @default(now())

  user User @relation("pushSubscriptions", fields: [userId], references: [id])
}
```

- [ ] **Step 2: Add relations to User model**

Add these relations to the existing User model (after the existing `sessions Session[]` line):

```prisma
  emailLogs         EmailLog[]       @relation("emailLogs")
  emailRules        EmailRule[]      @relation("emailRules")
  conversations     Conversation[]   @relation("conversations")
  chatMessages      ChatMessage[]    @relation("chatMessages")
  notifications     Notification[]   @relation("notifications")
  pushSubscriptions PushSubscription[] @relation("pushSubscriptions")
```

- [ ] **Step 3: Add new constants to lib/constants.ts**

Append to `lib/constants.ts`:

```ts
export const EMAIL_STATUS = {
  QUEUED: "QUEUED",
  HELD: "HELD",
  SENT: "SENT",
  FAILED: "FAILED",
  BLOCKED: "BLOCKED",
} as const;

export type EmailStatus = (typeof EMAIL_STATUS)[keyof typeof EMAIL_STATUS];

export const EMAIL_RULE_TYPE = {
  BLOCK_EMAIL: "BLOCK_EMAIL",
  BLOCK_CATEGORY: "BLOCK_CATEGORY",
  HOLD_ALL: "HOLD_ALL",
  HOLD_USER: "HOLD_USER",
} as const;

export type EmailRuleType =
  (typeof EMAIL_RULE_TYPE)[keyof typeof EMAIL_RULE_TYPE];

export const NOTIFICATION_TYPE = {
  ORDER: "ORDER",
  PROMO: "PROMO",
  CHAT: "CHAT",
  SYSTEM: "SYSTEM",
} as const;

export type NotificationType =
  (typeof NOTIFICATION_TYPE)[keyof typeof NOTIFICATION_TYPE];

export const EMAIL_CATEGORIES = [
  "auth",
  "order",
  "promo",
  "review",
  "system",
  "chat",
] as const;

export type EmailCategory = (typeof EMAIL_CATEGORIES)[number];
```

- [ ] **Step 4: Run prisma generate**

```bash
npx prisma generate
```

- [ ] **Step 5: Commit**

```bash
git add prisma/schema.prisma lib/constants.ts
git commit -m "feat(phase2): add EmailLog, EmailRule, Conversation, ChatMessage, Notification, PushSubscription models"
```

---

## Task 3: Email Rules Engine

**Files:**
- Create: `modules/email/rules.ts`
- Test: `tests/modules/email/rules.test.ts`

- [ ] **Step 1: Write rules engine tests**

Create `tests/modules/email/rules.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { checkEmailRules, type EmailRuleCheck } from "@/modules/email/rules";

describe("email rules engine", () => {
  const baseCheck: EmailRuleCheck = {
    toEmail: "customer@example.com",
    toUserId: "user-1",
    category: "order",
  };

  it("returns SEND when no rules match", () => {
    const result = checkEmailRules([], baseCheck);
    expect(result.action).toBe("SEND");
  });

  it("returns BLOCKED when email is blocked", () => {
    const rules = [
      {
        id: "r1",
        type: "BLOCK_EMAIL" as const,
        targetEmail: "customer@example.com",
        targetUserId: null,
        targetCategory: null,
        active: true,
      },
    ];
    const result = checkEmailRules(rules, baseCheck);
    expect(result.action).toBe("BLOCKED");
    expect(result.ruleId).toBe("r1");
  });

  it("returns BLOCKED when category is blocked", () => {
    const rules = [
      {
        id: "r2",
        type: "BLOCK_CATEGORY" as const,
        targetEmail: null,
        targetUserId: null,
        targetCategory: "order",
        active: true,
      },
    ];
    const result = checkEmailRules(rules, baseCheck);
    expect(result.action).toBe("BLOCKED");
  });

  it("returns HELD when user is held", () => {
    const rules = [
      {
        id: "r3",
        type: "HOLD_USER" as const,
        targetEmail: null,
        targetUserId: "user-1",
        targetCategory: null,
        active: true,
      },
    ];
    const result = checkEmailRules(rules, baseCheck);
    expect(result.action).toBe("HELD");
  });

  it("returns HELD when HOLD_ALL is active", () => {
    const rules = [
      {
        id: "r4",
        type: "HOLD_ALL" as const,
        targetEmail: null,
        targetUserId: null,
        targetCategory: null,
        active: true,
      },
    ];
    const result = checkEmailRules(rules, baseCheck);
    expect(result.action).toBe("HELD");
  });

  it("ignores inactive rules", () => {
    const rules = [
      {
        id: "r5",
        type: "BLOCK_EMAIL" as const,
        targetEmail: "customer@example.com",
        targetUserId: null,
        targetCategory: null,
        active: false,
      },
    ];
    const result = checkEmailRules(rules, baseCheck);
    expect(result.action).toBe("SEND");
  });

  it("BLOCK takes priority over HOLD", () => {
    const rules = [
      {
        id: "r6",
        type: "HOLD_ALL" as const,
        targetEmail: null,
        targetUserId: null,
        targetCategory: null,
        active: true,
      },
      {
        id: "r7",
        type: "BLOCK_EMAIL" as const,
        targetEmail: "customer@example.com",
        targetUserId: null,
        targetCategory: null,
        active: true,
      },
    ];
    const result = checkEmailRules(rules, baseCheck);
    expect(result.action).toBe("BLOCKED");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/modules/email/rules.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement rules engine**

Create `modules/email/rules.ts`:
```ts
export type EmailRuleLike = {
  id: string;
  type: "BLOCK_EMAIL" | "BLOCK_CATEGORY" | "HOLD_ALL" | "HOLD_USER";
  targetEmail: string | null;
  targetUserId: string | null;
  targetCategory: string | null;
  active: boolean;
};

export type EmailRuleCheck = {
  toEmail: string;
  toUserId: string | null;
  category: string;
};

export type RuleResult =
  | { action: "SEND" }
  | { action: "BLOCKED"; ruleId: string }
  | { action: "HELD"; ruleId: string };

export function checkEmailRules(
  rules: EmailRuleLike[],
  check: EmailRuleCheck,
): RuleResult {
  const activeRules = rules.filter((r) => r.active);

  // Check BLOCK rules first (higher priority)
  for (const rule of activeRules) {
    if (
      rule.type === "BLOCK_EMAIL" &&
      rule.targetEmail === check.toEmail
    ) {
      return { action: "BLOCKED", ruleId: rule.id };
    }
    if (
      rule.type === "BLOCK_CATEGORY" &&
      rule.targetCategory === check.category
    ) {
      return { action: "BLOCKED", ruleId: rule.id };
    }
  }

  // Check HOLD rules second
  for (const rule of activeRules) {
    if (rule.type === "HOLD_ALL") {
      return { action: "HELD", ruleId: rule.id };
    }
    if (
      rule.type === "HOLD_USER" &&
      rule.targetUserId === check.toUserId
    ) {
      return { action: "HELD", ruleId: rule.id };
    }
  }

  return { action: "SEND" };
}

export async function getActiveRules(): Promise<EmailRuleLike[]> {
  const { prisma } = await import("@/lib/prisma");
  return prisma.emailRule.findMany({ where: { active: true } });
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run tests/modules/email/rules.test.ts
```

Expected: PASS — all 7 tests pass.

- [ ] **Step 5: Commit**

```bash
git add modules/email/rules.ts tests/modules/email/
git commit -m "feat(phase2): email rules engine with block/hold logic and priority"
```

---

## Task 4: React Email Templates

**Files:**
- Create: `emails/base-layout.tsx`
- Create: `emails/registration-welcome.tsx`
- Create: `emails/email-verification.tsx`
- Create: `emails/order-confirmation.tsx`
- Create: `emails/order-ready.tsx`
- Create: `emails/order-cancelled.tsx`

- [ ] **Step 1: Create base email layout**

Create `emails/base-layout.tsx`:
```tsx
import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Preview,
  Section,
  Text,
} from "@react-email/components";

type BaseLayoutProps = {
  preview: string;
  children: React.ReactNode;
};

export function BaseLayout({ preview, children }: BaseLayoutProps) {
  return (
    <Html>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Section style={headerStyle}>
            <Heading style={logoStyle}>🔥 Roaster Tan</Heading>
          </Section>
          <Section style={contentStyle}>{children}</Section>
          <Hr style={hrStyle} />
          <Section style={footerStyle}>
            <Text style={footerTextStyle}>
              Roaster Tan — Fresh Filipino Bowls, Monday–Saturday
            </Text>
            <Text style={footerTextStyle}>
              This email was sent by Roaster Tan. If you didn&apos;t expect
              this, please ignore it.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const bodyStyle = {
  backgroundColor: "#FFFAF5",
  fontFamily: "'Poppins', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
};

const containerStyle = {
  maxWidth: "600px",
  margin: "0 auto",
  padding: "20px",
};

const headerStyle = {
  textAlign: "center" as const,
  padding: "24px 0",
};

const logoStyle = {
  fontSize: "28px",
  fontWeight: "800",
  color: "#FF6B35",
  margin: "0",
};

const contentStyle = {
  backgroundColor: "#FFFFFF",
  borderRadius: "16px",
  padding: "32px",
  border: "1px solid #FFE0CC",
};

const hrStyle = {
  borderColor: "#FFE0CC",
  margin: "24px 0",
};

const footerStyle = {
  textAlign: "center" as const,
  padding: "16px 0",
};

const footerTextStyle = {
  fontSize: "12px",
  color: "#8B9DAF",
  margin: "4px 0",
};
```

- [ ] **Step 2: Create registration welcome email**

Create `emails/registration-welcome.tsx`:
```tsx
import { Heading, Text, Button, Section } from "@react-email/components";
import { BaseLayout } from "./base-layout";

type RegistrationWelcomeProps = {
  name: string;
  loginUrl: string;
};

export function RegistrationWelcome({ name, loginUrl }: RegistrationWelcomeProps) {
  return (
    <BaseLayout preview={`Welcome to Roaster Tan, ${name}!`}>
      <Heading style={{ fontSize: "24px", color: "#073B4C", margin: "0 0 16px" }}>
        Welcome, {name}! 🎉
      </Heading>
      <Text style={{ fontSize: "16px", color: "#073B4C", lineHeight: "1.6" }}>
        Thanks for joining Roaster Tan! We serve fresh Filipino bowls daily —
        rice and soft-boiled egg included in every order.
      </Text>
      <Text style={{ fontSize: "16px", color: "#073B4C", lineHeight: "1.6" }}>
        Order online, pick up Monday–Saturday. Check out today&apos;s menu!
      </Text>
      <Section style={{ textAlign: "center", margin: "24px 0" }}>
        <Button
          href={loginUrl}
          style={{
            backgroundColor: "#FF6B35",
            color: "#FFFFFF",
            padding: "14px 28px",
            borderRadius: "12px",
            fontSize: "16px",
            fontWeight: "600",
            textDecoration: "none",
          }}
        >
          View Today&apos;s Menu
        </Button>
      </Section>
    </BaseLayout>
  );
}

export default RegistrationWelcome;
```

- [ ] **Step 3: Create email verification email**

Create `emails/email-verification.tsx`:
```tsx
import { Heading, Text, Button, Section, Code } from "@react-email/components";
import { BaseLayout } from "./base-layout";

type EmailVerificationProps = {
  name: string;
  verificationUrl: string;
  code?: string;
};

export function EmailVerification({
  name,
  verificationUrl,
  code,
}: EmailVerificationProps) {
  return (
    <BaseLayout preview="Verify your email address">
      <Heading style={{ fontSize: "24px", color: "#073B4C", margin: "0 0 16px" }}>
        Verify your email
      </Heading>
      <Text style={{ fontSize: "16px", color: "#073B4C", lineHeight: "1.6" }}>
        Hi {name}, please verify your email address to complete your
        registration.
      </Text>
      <Section style={{ textAlign: "center", margin: "24px 0" }}>
        <Button
          href={verificationUrl}
          style={{
            backgroundColor: "#FF6B35",
            color: "#FFFFFF",
            padding: "14px 28px",
            borderRadius: "12px",
            fontSize: "16px",
            fontWeight: "600",
            textDecoration: "none",
          }}
        >
          Verify Email
        </Button>
      </Section>
      {code && (
        <Text style={{ fontSize: "14px", color: "#8B9DAF", textAlign: "center" }}>
          Or enter this code:{" "}
          <Code style={{ fontSize: "18px", fontWeight: "bold", color: "#FF6B35" }}>
            {code}
          </Code>
        </Text>
      )}
      <Text style={{ fontSize: "13px", color: "#8B9DAF", marginTop: "24px" }}>
        This link expires in 24 hours. If you didn&apos;t create an account,
        ignore this email.
      </Text>
    </BaseLayout>
  );
}

export default EmailVerification;
```

- [ ] **Step 4: Create order confirmation email**

Create `emails/order-confirmation.tsx`:
```tsx
import { Heading, Text, Section, Row, Column, Hr } from "@react-email/components";
import { BaseLayout } from "./base-layout";

type OrderItem = {
  name: string;
  quantity: number;
  unitPrice: number;
};

type OrderConfirmationProps = {
  customerName: string;
  orderNumber: string;
  items: OrderItem[];
  totalPrice: number;
  paymentMethod: string;
  pickupTime: string;
  orderUrl: string;
};

function formatPHP(amount: number): string {
  return `₱${amount.toFixed(2)}`;
}

export function OrderConfirmation({
  customerName,
  orderNumber,
  items,
  totalPrice,
  paymentMethod,
  pickupTime,
  orderUrl,
}: OrderConfirmationProps) {
  return (
    <BaseLayout preview={`Order ${orderNumber} confirmed!`}>
      <Heading style={{ fontSize: "24px", color: "#073B4C", margin: "0 0 8px" }}>
        Order Confirmed! 🎉
      </Heading>
      <Text style={{ fontSize: "14px", color: "#8B9DAF", margin: "0 0 20px" }}>
        Order #{orderNumber}
      </Text>
      <Text style={{ fontSize: "16px", color: "#073B4C" }}>
        Hi {customerName}, your order has been placed successfully.
      </Text>

      <Hr style={{ borderColor: "#FFE0CC", margin: "20px 0" }} />

      {/* Invoice Items */}
      {items.map((item, i) => (
        <Row key={i} style={{ marginBottom: "8px" }}>
          <Column style={{ width: "60%" }}>
            <Text style={{ fontSize: "14px", color: "#073B4C", margin: "0" }}>
              {item.quantity}× {item.name}
            </Text>
          </Column>
          <Column style={{ width: "40%", textAlign: "right" }}>
            <Text style={{ fontSize: "14px", color: "#073B4C", margin: "0", fontWeight: "600" }}>
              {formatPHP(item.unitPrice * item.quantity)}
            </Text>
          </Column>
        </Row>
      ))}

      <Hr style={{ borderColor: "#FFE0CC", margin: "16px 0" }} />

      <Row>
        <Column style={{ width: "60%" }}>
          <Text style={{ fontSize: "16px", color: "#073B4C", margin: "0", fontWeight: "700" }}>
            Total
          </Text>
        </Column>
        <Column style={{ width: "40%", textAlign: "right" }}>
          <Text style={{ fontSize: "18px", color: "#FF6B35", margin: "0", fontWeight: "700" }}>
            {formatPHP(totalPrice)}
          </Text>
        </Column>
      </Row>

      <Hr style={{ borderColor: "#FFE0CC", margin: "20px 0" }} />

      <Text style={{ fontSize: "14px", color: "#073B4C" }}>
        <strong>Payment:</strong>{" "}
        {paymentMethod === "GCASH" ? "📱 GCash" : "💵 Cash on Pickup"}
      </Text>
      <Text style={{ fontSize: "14px", color: "#073B4C" }}>
        <strong>Pickup:</strong> {pickupTime}
      </Text>

      <Section style={{ textAlign: "center", margin: "24px 0" }}>
        <a
          href={orderUrl}
          style={{
            backgroundColor: "#FF6B35",
            color: "#FFFFFF",
            padding: "14px 28px",
            borderRadius: "12px",
            fontSize: "16px",
            fontWeight: "600",
            textDecoration: "none",
            display: "inline-block",
          }}
        >
          Track Your Order
        </a>
      </Section>
    </BaseLayout>
  );
}

export default OrderConfirmation;
```

- [ ] **Step 5: Create order ready and order cancelled emails**

Create `emails/order-ready.tsx`:
```tsx
import { Heading, Text, Section } from "@react-email/components";
import { BaseLayout } from "./base-layout";

type OrderReadyProps = {
  customerName: string;
  orderNumber: string;
  orderUrl: string;
};

export function OrderReady({ customerName, orderNumber, orderUrl }: OrderReadyProps) {
  return (
    <BaseLayout preview={`Order ${orderNumber} is ready for pickup!`}>
      <Heading style={{ fontSize: "24px", color: "#073B4C", margin: "0 0 16px" }}>
        Your order is ready! 🔥
      </Heading>
      <Text style={{ fontSize: "16px", color: "#073B4C", lineHeight: "1.6" }}>
        Hi {customerName}, your order <strong>#{orderNumber}</strong> is ready
        for pickup! Come get it while it&apos;s hot.
      </Text>
      <Text style={{ fontSize: "16px", color: "#073B4C", lineHeight: "1.6" }}>
        Show your QR code at the counter for quick pickup.
      </Text>
      <Section style={{ textAlign: "center", margin: "24px 0" }}>
        <a
          href={orderUrl}
          style={{
            backgroundColor: "#06D6A0",
            color: "#FFFFFF",
            padding: "14px 28px",
            borderRadius: "12px",
            fontSize: "16px",
            fontWeight: "600",
            textDecoration: "none",
            display: "inline-block",
          }}
        >
          View QR Code
        </a>
      </Section>
    </BaseLayout>
  );
}

export default OrderReady;
```

Create `emails/order-cancelled.tsx`:
```tsx
import { Heading, Text } from "@react-email/components";
import { BaseLayout } from "./base-layout";

type OrderCancelledProps = {
  customerName: string;
  orderNumber: string;
  reason?: string;
  refundNote?: string;
};

export function OrderCancelled({
  customerName,
  orderNumber,
  reason,
  refundNote,
}: OrderCancelledProps) {
  return (
    <BaseLayout preview={`Order ${orderNumber} has been cancelled`}>
      <Heading style={{ fontSize: "24px", color: "#073B4C", margin: "0 0 16px" }}>
        Order Cancelled
      </Heading>
      <Text style={{ fontSize: "16px", color: "#073B4C", lineHeight: "1.6" }}>
        Hi {customerName}, your order <strong>#{orderNumber}</strong> has been
        cancelled.
      </Text>
      {reason && (
        <Text style={{ fontSize: "14px", color: "#8B9DAF", lineHeight: "1.6" }}>
          <strong>Reason:</strong> {reason}
        </Text>
      )}
      {refundNote && (
        <Text style={{ fontSize: "14px", color: "#06D6A0", lineHeight: "1.6" }}>
          <strong>Refund:</strong> {refundNote}
        </Text>
      )}
      <Text style={{ fontSize: "16px", color: "#073B4C", lineHeight: "1.6", marginTop: "16px" }}>
        We hope to serve you again soon! Check out today&apos;s menu for
        new options.
      </Text>
    </BaseLayout>
  );
}

export default OrderCancelled;
```

- [ ] **Step 6: Commit**

```bash
git add emails/
git commit -m "feat(phase2): React Email templates — welcome, verification, order confirmation, ready, cancelled"
```

---

## Task 5: Email Send Module + Template Registry

**Files:**
- Create: `modules/email/send.ts`
- Create: `modules/email/templates.ts`
- Test: `tests/modules/email/templates.test.ts`

- [ ] **Step 1: Write template registry test**

Create `tests/modules/email/templates.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { getTemplate, getAllTemplateNames } from "@/modules/email/templates";

describe("email template registry", () => {
  it("returns template for registration-welcome", () => {
    const tmpl = getTemplate("registration-welcome");
    expect(tmpl).toBeDefined();
    expect(tmpl!.subject).toContain("Welcome");
    expect(tmpl!.category).toBe("auth");
  });

  it("returns template for order-confirmation", () => {
    const tmpl = getTemplate("order-confirmation");
    expect(tmpl).toBeDefined();
    expect(tmpl!.category).toBe("order");
  });

  it("returns undefined for unknown template", () => {
    const tmpl = getTemplate("nonexistent");
    expect(tmpl).toBeUndefined();
  });

  it("getAllTemplateNames returns all registered templates", () => {
    const names = getAllTemplateNames();
    expect(names).toContain("registration-welcome");
    expect(names).toContain("order-confirmation");
    expect(names).toContain("order-ready");
    expect(names).toContain("order-cancelled");
    expect(names).toContain("email-verification");
    expect(names.length).toBeGreaterThanOrEqual(5);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/modules/email/templates.test.ts
```

- [ ] **Step 3: Implement template registry**

Create `modules/email/templates.ts`:
```ts
type TemplateRegistryEntry = {
  subject: string | ((...args: any[]) => string);
  category: string;
  component: string; // Path reference to email component
};

const TEMPLATES: Record<string, TemplateRegistryEntry> = {
  "registration-welcome": {
    subject: "Welcome to Roaster Tan! 🔥",
    category: "auth",
    component: "emails/registration-welcome",
  },
  "email-verification": {
    subject: "Verify your email — Roaster Tan",
    category: "auth",
    component: "emails/email-verification",
  },
  "order-confirmation": {
    subject: "Order Confirmed! 🎉",
    category: "order",
    component: "emails/order-confirmation",
  },
  "order-ready": {
    subject: "Your order is ready for pickup! 🔥",
    category: "order",
    component: "emails/order-ready",
  },
  "order-cancelled": {
    subject: "Order Cancelled",
    category: "order",
    component: "emails/order-cancelled",
  },
};

export function getTemplate(
  name: string,
): TemplateRegistryEntry | undefined {
  return TEMPLATES[name];
}

export function getAllTemplateNames(): string[] {
  return Object.keys(TEMPLATES);
}

export function getSubject(name: string, data?: any): string {
  const tmpl = TEMPLATES[name];
  if (!tmpl) return "Roaster Tan";
  if (typeof tmpl.subject === "function") return tmpl.subject(data);
  return tmpl.subject;
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run tests/modules/email/templates.test.ts
```

Expected: PASS — all 4 tests pass.

- [ ] **Step 5: Implement email send module**

Create `modules/email/send.ts`:
```ts
import { render } from "@react-email/components";
import nodemailer from "nodemailer";
import { checkEmailRules, getActiveRules } from "./rules";
import { getTemplate, getSubject } from "./templates";

const transporter = nodemailer.createTransport({
  host: "smtp.sendgrid.net",
  port: 587,
  auth: {
    user: "apikey",
    pass: process.env.SENDGRID_API_KEY!,
  },
});

type SendEmailParams = {
  to: string;
  toUserId?: string | null;
  templateName: string;
  templateProps: Record<string, any>;
};

type SendResult =
  | { status: "SENT"; emailLogId: string }
  | { status: "HELD"; emailLogId: string; ruleId: string }
  | { status: "BLOCKED"; emailLogId: string; ruleId: string }
  | { status: "FAILED"; emailLogId: string; error: string };

export async function sendEmail(params: SendEmailParams): Promise<SendResult> {
  const { prisma } = await import("@/lib/prisma");
  const template = getTemplate(params.templateName);

  if (!template) {
    throw new Error(`Unknown email template: ${params.templateName}`);
  }

  const subject = getSubject(params.templateName, params.templateProps);

  // Create log entry
  const log = await prisma.emailLog.create({
    data: {
      toEmail: params.to,
      toUserId: params.toUserId,
      templateName: params.templateName,
      subject,
      status: "QUEUED",
      category: template.category,
    },
  });

  // Check rules
  const rules = await getActiveRules();
  const ruleResult = checkEmailRules(rules, {
    toEmail: params.to,
    toUserId: params.toUserId ?? null,
    category: template.category,
  });

  if (ruleResult.action === "BLOCKED") {
    await prisma.emailLog.update({
      where: { id: log.id },
      data: { status: "BLOCKED" },
    });
    return { status: "BLOCKED", emailLogId: log.id, ruleId: ruleResult.ruleId };
  }

  if (ruleResult.action === "HELD") {
    await prisma.emailLog.update({
      where: { id: log.id },
      data: { status: "HELD" },
    });
    return { status: "HELD", emailLogId: log.id, ruleId: ruleResult.ruleId };
  }

  // Render and send
  try {
    const { default: EmailComponent } = await import(
      `@/emails/${params.templateName}`
    );
    const html = await render(EmailComponent(params.templateProps));

    await transporter.sendMail({
      from: `"Roaster Tan" <${process.env.EMAIL_FROM ?? "noreply@roastertan.com"}>`,
      to: params.to,
      subject,
      html,
    });

    await prisma.emailLog.update({
      where: { id: log.id },
      data: { status: "SENT", sentAt: new Date() },
    });

    return { status: "SENT", emailLogId: log.id };
  } catch (error: any) {
    await prisma.emailLog.update({
      where: { id: log.id },
      data: { status: "FAILED", error: error.message ?? "Unknown error" },
    });
    return { status: "FAILED", emailLogId: log.id, error: error.message };
  }
}

export async function releaseHeldEmail(emailLogId: string): Promise<SendResult> {
  const { prisma } = await import("@/lib/prisma");
  const log = await prisma.emailLog.findUnique({ where: { id: emailLogId } });

  if (!log || log.status !== "HELD") {
    throw new Error("Email not found or not in HELD status");
  }

  // Re-render and send (bypass rules)
  try {
    const { default: EmailComponent } = await import(
      `@/emails/${log.templateName}`
    );
    const html = await render(EmailComponent({}));

    await transporter.sendMail({
      from: `"Roaster Tan" <${process.env.EMAIL_FROM ?? "noreply@roastertan.com"}>`,
      to: log.toEmail,
      subject: log.subject,
      html,
    });

    await prisma.emailLog.update({
      where: { id: emailLogId },
      data: { status: "SENT", sentAt: new Date() },
    });

    return { status: "SENT", emailLogId };
  } catch (error: any) {
    await prisma.emailLog.update({
      where: { id: emailLogId },
      data: { status: "FAILED", error: error.message },
    });
    return { status: "FAILED", emailLogId, error: error.message };
  }
}
```

- [ ] **Step 6: Add SENDGRID_API_KEY and EMAIL_FROM to .env.example**

Append to `.env.example`:
```env

# SendGrid (SMTP relay)
SENDGRID_API_KEY=""
EMAIL_FROM="noreply@roastertan.com"

# Web Push (VAPID keys - generate with: npx web-push generate-vapid-keys)
NEXT_PUBLIC_VAPID_PUBLIC_KEY=""
VAPID_PRIVATE_KEY=""
```

- [ ] **Step 7: Commit**

```bash
git add modules/email/ tests/modules/email/ .env.example
git commit -m "feat(phase2): email send module with SendGrid SMTP, rules check, and template registry"
```

---

## Task 6: Inngest Setup + Email Event Functions

**Files:**
- Create: `inngest/client.ts`
- Create: `inngest/functions/send-email.ts`
- Create: `inngest/functions/order-events.ts`
- Create: `app/api/inngest/route.ts`

- [ ] **Step 1: Create Inngest client**

Create `inngest/client.ts`:
```ts
import { Inngest } from "inngest";

export const inngest = new Inngest({
  id: "roastertan",
  name: "Roaster Tan",
});
```

- [ ] **Step 2: Create email send function**

Create `inngest/functions/send-email.ts`:
```ts
import { inngest } from "../client";
import { sendEmail } from "@/modules/email/send";

export const sendEmailFunction = inngest.createFunction(
  {
    id: "send-email",
    name: "Send Email",
    retries: 3,
  },
  { event: "email/send" },
  async ({ event }) => {
    const { to, toUserId, templateName, templateProps } = event.data;

    const result = await sendEmail({
      to,
      toUserId,
      templateName,
      templateProps,
    });

    return result;
  },
);
```

- [ ] **Step 3: Create order event functions**

Create `inngest/functions/order-events.ts`:
```ts
import { inngest } from "../client";

export const onOrderCreated = inngest.createFunction(
  {
    id: "on-order-created",
    name: "Handle Order Created",
  },
  { event: "order/created" },
  async ({ event, step }) => {
    const { orderId, userId, userEmail, userName, orderNumber, items, totalPrice, paymentMethod, pickupTime } = event.data;

    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

    // Send confirmation email
    await step.sendEvent("send-order-confirmation", {
      name: "email/send",
      data: {
        to: userEmail,
        toUserId: userId,
        templateName: "order-confirmation",
        templateProps: {
          customerName: userName,
          orderNumber,
          items,
          totalPrice,
          paymentMethod,
          pickupTime,
          orderUrl: `${baseUrl}/orders/${orderId}`,
        },
      },
    });

    // Create in-app notification
    await step.run("create-notification", async () => {
      const { prisma } = await import("@/lib/prisma");
      await prisma.notification.create({
        data: {
          userId,
          type: "ORDER",
          title: "Order Placed!",
          message: `Your order #${orderNumber} has been placed.`,
          link: `/orders/${orderId}`,
        },
      });
    });
  },
);

export const onOrderReady = inngest.createFunction(
  {
    id: "on-order-ready",
    name: "Handle Order Ready",
  },
  { event: "order/ready" },
  async ({ event, step }) => {
    const { orderId, userId, userEmail, userName, orderNumber } = event.data;

    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

    // Send ready email
    await step.sendEvent("send-order-ready-email", {
      name: "email/send",
      data: {
        to: userEmail,
        toUserId: userId,
        templateName: "order-ready",
        templateProps: {
          customerName: userName,
          orderNumber,
          orderUrl: `${baseUrl}/orders/${orderId}`,
        },
      },
    });

    // Create in-app notification
    await step.run("create-ready-notification", async () => {
      const { prisma } = await import("@/lib/prisma");
      await prisma.notification.create({
        data: {
          userId,
          type: "ORDER",
          title: "Order Ready! 🔥",
          message: `Order #${orderNumber} is ready for pickup!`,
          link: `/orders/${orderId}`,
        },
      });
    });

    // Send web push notification
    await step.run("send-push-notification", async () => {
      const { sendPushToUser } = await import("@/modules/notifications/web-push");
      await sendPushToUser(userId, {
        title: "Order Ready! 🔥",
        body: `Order #${orderNumber} is ready for pickup!`,
        url: `/orders/${orderId}`,
      });
    });
  },
);

export const onOrderCancelled = inngest.createFunction(
  {
    id: "on-order-cancelled",
    name: "Handle Order Cancelled",
  },
  { event: "order/cancelled" },
  async ({ event, step }) => {
    const { orderId, userId, userEmail, userName, orderNumber, reason, refundNote } = event.data;

    await step.sendEvent("send-order-cancelled-email", {
      name: "email/send",
      data: {
        to: userEmail,
        toUserId: userId,
        templateName: "order-cancelled",
        templateProps: {
          customerName: userName,
          orderNumber,
          reason,
          refundNote,
        },
      },
    });

    await step.run("create-cancelled-notification", async () => {
      const { prisma } = await import("@/lib/prisma");
      await prisma.notification.create({
        data: {
          userId,
          type: "ORDER",
          title: "Order Cancelled",
          message: `Order #${orderNumber} has been cancelled.`,
          link: `/orders/${orderId}`,
        },
      });
    });
  },
);
```

- [ ] **Step 4: Create Inngest serve route**

Create `app/api/inngest/route.ts`:
```ts
import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import { sendEmailFunction } from "@/inngest/functions/send-email";
import { onOrderCreated, onOrderReady, onOrderCancelled } from "@/inngest/functions/order-events";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    sendEmailFunction,
    onOrderCreated,
    onOrderReady,
    onOrderCancelled,
  ],
});
```

- [ ] **Step 5: Wire order status changes to emit Inngest events**

Modify `modules/ordering/orders.ts` — update the `updateOrderStatus` function to emit Inngest events when transitioning to READY or CANCELLED. Add to the end of the function, after the Pusher trigger:

```ts
// At the top of the file, add:
// import { inngest } from "@/inngest/client";

// Inside updateOrderStatus, after triggerOrderUpdate:
if (newStatus === "READY") {
  const orderWithUser = await prisma.order.findUnique({
    where: { id: orderId },
    include: { user: true },
  });
  if (orderWithUser) {
    await inngest.send({
      name: "order/ready",
      data: {
        orderId,
        userId: orderWithUser.userId,
        userEmail: orderWithUser.user.email,
        userName: orderWithUser.user.name,
        orderNumber: orderWithUser.orderNumber,
      },
    });
  }
}

if (newStatus === "CANCELLED") {
  const orderWithUser = await prisma.order.findUnique({
    where: { id: orderId },
    include: { user: true },
  });
  if (orderWithUser) {
    await inngest.send({
      name: "order/cancelled",
      data: {
        orderId,
        userId: orderWithUser.userId,
        userEmail: orderWithUser.user.email,
        userName: orderWithUser.user.name,
        orderNumber: orderWithUser.orderNumber,
        reason: orderWithUser.cancellationReason,
      },
    });
  }
}
```

Also wire `createOrder` to emit `order/created` event at the end:

```ts
// At the end of createOrder, after triggerNewOrder:
const { inngest } = await import("@/inngest/client");
const orderUser = await prisma.user.findUnique({ where: { id: data.userId } });
if (orderUser) {
  await inngest.send({
    name: "order/created",
    data: {
      orderId: order.id,
      userId: data.userId,
      userEmail: orderUser.email,
      userName: orderUser.name,
      orderNumber: order.orderNumber,
      items: orderItems.map((i) => ({
        name: dishMap.get(i.dishId)?.name ?? "Unknown",
        quantity: i.quantity,
        unitPrice: i.unitPrice,
      })),
      totalPrice: Number(order.totalPrice),
      paymentMethod: data.paymentMethod,
      pickupTime: data.pickupTime.toISOString(),
    },
  });
}
```

- [ ] **Step 6: Commit**

```bash
git add inngest/ app/api/inngest/ modules/ordering/orders.ts
git commit -m "feat(phase2): Inngest setup with email send and order event functions"
```

---

## Task 7: Email Hub Admin API Routes

**Files:**
- Create: `app/api/email/logs/route.ts`
- Create: `app/api/email/rules/route.ts`
- Create: `app/api/email/release/route.ts`
- Create: `app/api/email/send/route.ts`

- [ ] **Step 1: Create email logs API**

Create `app/api/email/logs/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { prisma } = await import("@/lib/prisma");
  const { searchParams } = request.nextUrl;

  const status = searchParams.get("status");
  const category = searchParams.get("category");
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = 50;

  const where: any = {};
  if (status) where.status = status;
  if (category) where.category = category;

  const [logs, total] = await Promise.all([
    prisma.emailLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: (page - 1) * limit,
      include: {
        toUser: { select: { name: true, email: true } },
      },
    }),
    prisma.emailLog.count({ where }),
  ]);

  return NextResponse.json({ logs, total, page, pages: Math.ceil(total / limit) });
}
```

- [ ] **Step 2: Create email rules API**

Create `app/api/email/rules/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";

export async function GET() {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { prisma } = await import("@/lib/prisma");
  const rules = await prisma.emailRule.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      targetUser: { select: { name: true, email: true } },
    },
  });

  return NextResponse.json(rules);
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { prisma } = await import("@/lib/prisma");
  const data = await request.json();

  const rule = await prisma.emailRule.create({
    data: {
      type: data.type,
      targetEmail: data.targetEmail ?? null,
      targetUserId: data.targetUserId ?? null,
      targetCategory: data.targetCategory ?? null,
      active: data.active ?? true,
    },
  });

  return NextResponse.json(rule, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { prisma } = await import("@/lib/prisma");
  const { searchParams } = request.nextUrl;
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "Missing rule ID" }, { status: 400 });
  }

  await prisma.emailRule.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
```

- [ ] **Step 3: Create email release API**

Create `app/api/email/release/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { releaseHeldEmail } from "@/modules/email/send";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { emailLogIds } = await request.json();

  if (!Array.isArray(emailLogIds) || emailLogIds.length === 0) {
    return NextResponse.json(
      { error: "emailLogIds must be a non-empty array" },
      { status: 400 },
    );
  }

  const results = await Promise.allSettled(
    emailLogIds.map((id: string) => releaseHeldEmail(id)),
  );

  const summary = results.map((r, i) => ({
    id: emailLogIds[i],
    status: r.status === "fulfilled" ? r.value.status : "FAILED",
    error: r.status === "rejected" ? r.reason?.message : undefined,
  }));

  return NextResponse.json({ results: summary });
}
```

- [ ] **Step 4: Create manual email send API**

Create `app/api/email/send/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { inngest } = await import("@/inngest/client");
  const data = await request.json();
  const { to, toUserId, templateName, templateProps } = data;

  if (!to || !templateName) {
    return NextResponse.json(
      { error: "to and templateName are required" },
      { status: 400 },
    );
  }

  await inngest.send({
    name: "email/send",
    data: { to, toUserId, templateName, templateProps: templateProps ?? {} },
  });

  return NextResponse.json({ queued: true });
}
```

- [ ] **Step 5: Commit**

```bash
git add app/api/email/
git commit -m "feat(phase2): email hub API routes — logs, rules, release, and manual send"
```

---

## Task 8: Chat Module

**Files:**
- Create: `modules/chat/conversations.ts`
- Create: `modules/chat/messages.ts`
- Create: `app/api/chat/conversations/route.ts`
- Create: `app/api/chat/conversations/[id]/messages/route.ts`
- Test: `tests/modules/chat/conversations.test.ts`

- [ ] **Step 1: Write conversation tests**

Create `tests/modules/chat/conversations.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { formatConversationPreview, getTimeAgo } from "@/modules/chat/conversations";

describe("conversation helpers", () => {
  it("formatConversationPreview truncates long messages", () => {
    const long = "a".repeat(200);
    const preview = formatConversationPreview(long);
    expect(preview.length).toBeLessThanOrEqual(103);
    expect(preview.endsWith("...")).toBe(true);
  });

  it("formatConversationPreview keeps short messages", () => {
    const preview = formatConversationPreview("Hello");
    expect(preview).toBe("Hello");
  });

  it("getTimeAgo returns 'just now' for recent times", () => {
    const now = new Date();
    expect(getTimeAgo(now)).toBe("just now");
  });

  it("getTimeAgo returns minutes for recent past", () => {
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
    expect(getTimeAgo(fiveMinAgo)).toBe("5m ago");
  });
});
```

- [ ] **Step 2: Implement conversation module**

Create `modules/chat/conversations.ts`:
```ts
export function formatConversationPreview(text: string): string {
  if (text.length <= 100) return text;
  return text.substring(0, 100) + "...";
}

export function getTimeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

export async function getOrCreateConversation(customerId: string) {
  const { prisma } = await import("@/lib/prisma");

  const existing = await prisma.conversation.findFirst({
    where: { customerId },
    include: {
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
      customer: { select: { name: true, avatarUrl: true } },
    },
  });

  if (existing) return existing;

  return prisma.conversation.create({
    data: { customerId },
    include: {
      messages: true,
      customer: { select: { name: true, avatarUrl: true } },
    },
  });
}

export async function getAllConversations() {
  const { prisma } = await import("@/lib/prisma");

  return prisma.conversation.findMany({
    include: {
      customer: { select: { name: true, avatarUrl: true, email: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { lastMessageAt: "desc" },
  });
}
```

- [ ] **Step 3: Implement messages module**

Create `modules/chat/messages.ts`:
```ts
export async function getMessages(conversationId: string, limit = 50) {
  const { prisma } = await import("@/lib/prisma");

  return prisma.chatMessage.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
    take: limit,
    include: {
      sender: { select: { name: true, role: true, avatarUrl: true } },
    },
  });
}

export async function sendMessage(data: {
  conversationId: string;
  senderId: string;
  text: string;
  senderRole: string;
}) {
  const { prisma } = await import("@/lib/prisma");
  const { getPusher } = await import("@/modules/notifications/pusher");

  const message = await prisma.chatMessage.create({
    data: {
      conversationId: data.conversationId,
      senderId: data.senderId,
      text: data.text,
    },
    include: {
      sender: { select: { name: true, role: true, avatarUrl: true } },
    },
  });

  // Update conversation
  const updateData: any = { lastMessageAt: new Date() };
  if (data.senderRole === "CUSTOMER") {
    updateData.unreadByAdmin = { increment: 1 };
  } else {
    updateData.unreadByCustomer = { increment: 1 };
  }

  await prisma.conversation.update({
    where: { id: data.conversationId },
    data: updateData,
  });

  // Send real-time via Pusher
  const pusher = getPusher();
  await pusher.trigger(`chat-${data.conversationId}`, "new-message", {
    id: message.id,
    text: message.text,
    senderId: message.senderId,
    sender: message.sender,
    createdAt: message.createdAt,
  });

  // Notify admin channel of new chat activity
  await pusher.trigger("admin-chat", "message-received", {
    conversationId: data.conversationId,
    preview: data.text.substring(0, 100),
  });

  return message;
}

export async function markConversationRead(
  conversationId: string,
  readerRole: string,
) {
  const { prisma } = await import("@/lib/prisma");

  const updateData: any = {};
  if (readerRole === "ADMIN") {
    updateData.unreadByAdmin = 0;
  } else {
    updateData.unreadByCustomer = 0;
  }

  await prisma.conversation.update({
    where: { id: conversationId },
    data: updateData,
  });

  // Mark individual messages as read
  await prisma.chatMessage.updateMany({
    where: {
      conversationId,
      read: false,
      sender: { role: readerRole === "ADMIN" ? "CUSTOMER" : "ADMIN" },
    },
    data: { read: true },
  });
}
```

- [ ] **Step 4: Create chat API routes**

Create `app/api/chat/conversations/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { getOrCreateConversation, getAllConversations } from "@/modules/chat/conversations";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (isAdmin(session)) {
    const conversations = await getAllConversations();
    return NextResponse.json(conversations);
  }

  const conversation = await getOrCreateConversation(session.user.id);
  return NextResponse.json(conversation);
}
```

Create `app/api/chat/conversations/[id]/messages/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { getMessages, sendMessage, markConversationRead } from "@/modules/chat/messages";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const messages = await getMessages(id);

  // Mark as read
  await markConversationRead(id, session.user.role);

  return NextResponse.json(messages);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const { text } = await request.json();

  if (!text || text.trim().length === 0) {
    return NextResponse.json({ error: "Message text is required" }, { status: 400 });
  }

  const message = await sendMessage({
    conversationId: id,
    senderId: session.user.id,
    text: text.trim(),
    senderRole: session.user.role,
  });

  return NextResponse.json(message, { status: 201 });
}
```

- [ ] **Step 5: Run tests**

```bash
npx vitest run tests/modules/chat/
```

Expected: PASS — all 4 tests pass.

- [ ] **Step 6: Commit**

```bash
git add modules/chat/ app/api/chat/ tests/modules/chat/
git commit -m "feat(phase2): chat module with conversations, real-time messages via Pusher"
```

---

## Task 9: Web Push Notifications + In-App Notifications

**Files:**
- Create: `modules/notifications/web-push.ts`
- Create: `modules/notifications/in-app.ts`
- Create: `app/api/notifications/route.ts`
- Create: `app/api/notifications/subscribe/route.ts`
- Create: `public/sw.js`

- [ ] **Step 1: Install web-push**

```bash
npm install web-push
npm install -D @types/web-push
```

- [ ] **Step 2: Create web push module**

Create `modules/notifications/web-push.ts`:
```ts
import webpush from "web-push";

webpush.setVapidDetails(
  "mailto:admin@roastertan.com",
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!,
);

export async function sendPushToUser(
  userId: string,
  payload: { title: string; body: string; url?: string },
): Promise<void> {
  const { prisma } = await import("@/lib/prisma");

  const subscriptions = await prisma.pushSubscription.findMany({
    where: { userId },
  });

  const pushPayload = JSON.stringify(payload);

  await Promise.allSettled(
    subscriptions.map((sub) =>
      webpush
        .sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          pushPayload,
        )
        .catch(async (err) => {
          // Remove expired subscriptions
          if (err.statusCode === 410 || err.statusCode === 404) {
            await prisma.pushSubscription.delete({ where: { id: sub.id } });
          }
        }),
    ),
  );
}
```

- [ ] **Step 3: Create in-app notification module**

Create `modules/notifications/in-app.ts`:
```ts
export async function getNotifications(userId: string, limit = 20) {
  const { prisma } = await import("@/lib/prisma");

  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getUnreadCount(userId: string): Promise<number> {
  const { prisma } = await import("@/lib/prisma");

  return prisma.notification.count({
    where: { userId, read: false },
  });
}

export async function markAllRead(userId: string): Promise<void> {
  const { prisma } = await import("@/lib/prisma");

  await prisma.notification.updateMany({
    where: { userId, read: false },
    data: { read: true },
  });
}

export async function markRead(notificationId: string): Promise<void> {
  const { prisma } = await import("@/lib/prisma");

  await prisma.notification.update({
    where: { id: notificationId },
    data: { read: true },
  });
}
```

- [ ] **Step 4: Create notification API routes**

Create `app/api/notifications/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import {
  getNotifications,
  getUnreadCount,
  markAllRead,
  markRead,
} from "@/modules/notifications/in-app";

export async function GET() {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [notifications, unreadCount] = await Promise.all([
    getNotifications(session.user.id),
    getUnreadCount(session.user.id),
  ]);

  return NextResponse.json({ notifications, unreadCount });
}

export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { action, notificationId } = await request.json();

  if (action === "markAllRead") {
    await markAllRead(session.user.id);
  } else if (action === "markRead" && notificationId) {
    await markRead(notificationId);
  }

  return NextResponse.json({ success: true });
}
```

Create `app/api/notifications/subscribe/route.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { prisma } = await import("@/lib/prisma");
  const { endpoint, keys } = await request.json();

  if (!endpoint || !keys?.p256dh || !keys?.auth) {
    return NextResponse.json({ error: "Invalid subscription" }, { status: 400 });
  }

  await prisma.pushSubscription.upsert({
    where: { endpoint },
    update: { p256dh: keys.p256dh, auth: keys.auth, userId: session.user.id },
    create: {
      userId: session.user.id,
      endpoint,
      p256dh: keys.p256dh,
      auth: keys.auth,
    },
  });

  return NextResponse.json({ subscribed: true });
}
```

- [ ] **Step 5: Create service worker**

Create `public/sw.js`:
```js
self.addEventListener("push", function (event) {
  const data = event.data ? event.data.json() : {};

  const options = {
    body: data.body ?? "You have a new notification",
    icon: "/favicon.ico",
    badge: "/favicon.ico",
    data: { url: data.url ?? "/" },
    vibrate: [200, 100, 200],
  };

  event.waitUntil(
    self.registration.showNotification(data.title ?? "Roaster Tan", options),
  );
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();

  const url = event.notification.data?.url ?? "/";

  event.waitUntil(
    clients.matchAll({ type: "window" }).then(function (clientList) {
      for (const client of clientList) {
        if (client.url === url && "focus" in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(url);
      }
    }),
  );
});
```

- [ ] **Step 6: Commit**

```bash
git add modules/notifications/ app/api/notifications/ public/sw.js
git commit -m "feat(phase2): web push notifications, in-app notifications, and service worker"
```

---

## Task 10: Notification UI Components

**Files:**
- Create: `components/notifications/notification-bell.tsx`
- Create: `components/notifications/notification-dropdown.tsx`
- Create: `components/notifications/notification-item.tsx`
- Create: `components/notifications/push-permission.tsx`

- [ ] **Step 1: Create notification components**

Create `components/notifications/notification-item.tsx`:
```tsx
"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

type NotificationItemProps = {
  notification: {
    id: string;
    type: string;
    title: string;
    message: string;
    read: boolean;
    link: string | null;
    createdAt: string;
  };
  onMarkRead: (id: string) => void;
};

const TYPE_ICONS: Record<string, string> = {
  ORDER: "📦",
  PROMO: "🎉",
  CHAT: "💬",
  SYSTEM: "🔔",
};

export function NotificationItem({ notification, onMarkRead }: NotificationItemProps) {
  const content = (
    <div
      className={cn(
        "flex items-start gap-3 p-3 rounded-xl transition-colors cursor-pointer",
        notification.read ? "opacity-60" : "bg-primary/5",
      )}
      onClick={() => !notification.read && onMarkRead(notification.id)}
    >
      <span className="text-xl mt-0.5">
        {TYPE_ICONS[notification.type] ?? "🔔"}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground">
          {notification.title}
        </p>
        <p className="text-xs text-muted truncate">{notification.message}</p>
      </div>
      {!notification.read && (
        <div className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0" />
      )}
    </div>
  );

  if (notification.link) {
    return <Link href={notification.link}>{content}</Link>;
  }

  return content;
}
```

Create `components/notifications/notification-dropdown.tsx`:
```tsx
"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { NotificationItem } from "./notification-item";
import { Button } from "@/components/ui/button";

type NotificationDropdownProps = {
  open: boolean;
  onClose: () => void;
};

export function NotificationDropdown({ open, onClose }: NotificationDropdownProps) {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!open) return;
    fetch("/api/notifications")
      .then((r) => r.json())
      .then((data) => setNotifications(data.notifications ?? []))
      .finally(() => setLoading(false));
  }, [open]);

  async function handleMarkRead(id: string) {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "markRead", notificationId: id }),
    });
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
    );
  }

  async function handleMarkAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "markAllRead" }),
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className="absolute right-0 top-full mt-2 w-80 max-h-96 bg-surface border border-border rounded-2xl shadow-xl z-50 overflow-hidden"
          >
            <div className="p-3 border-b border-border flex items-center justify-between">
              <h3 className="font-heading font-bold text-sm">Notifications</h3>
              <Button size="sm" variant="ghost" onClick={handleMarkAllRead}>
                Mark all read
              </Button>
            </div>
            <div className="overflow-y-auto max-h-72">
              {loading ? (
                <p className="text-center text-muted py-8 text-sm">Loading...</p>
              ) : notifications.length === 0 ? (
                <p className="text-center text-muted py-8 text-sm">
                  No notifications yet
                </p>
              ) : (
                notifications.map((n) => (
                  <NotificationItem
                    key={n.id}
                    notification={n}
                    onMarkRead={handleMarkRead}
                  />
                ))
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
```

Create `components/notifications/notification-bell.tsx`:
```tsx
"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { NotificationDropdown } from "./notification-dropdown";
import { usePusherChannel } from "@/modules/notifications/use-pusher";

export function NotificationBell({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetch("/api/notifications")
      .then((r) => r.json())
      .then((data) => setUnreadCount(data.unreadCount ?? 0));
  }, []);

  usePusherChannel(`user-${userId}`, "notification", () => {
    setUnreadCount((prev) => prev + 1);
  });

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative text-xl hover:scale-110 transition-transform"
        aria-label="Notifications"
      >
        🔔
        {unreadCount > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -top-1 -right-1 bg-primary text-white text-xs rounded-full h-4 w-4 flex items-center justify-center font-bold"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </motion.span>
        )}
      </button>
      <NotificationDropdown
        open={open}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}
```

Create `components/notifications/push-permission.tsx`:
```tsx
"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";

export function PushPermission() {
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if ("Notification" in window) {
      setPermission(Notification.permission);
    }
  }, []);

  async function requestPermission() {
    setLoading(true);

    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);

      if (perm === "granted") {
        const registration = await navigator.serviceWorker.register("/sw.js");
        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
        });

        const json = subscription.toJSON();

        await fetch("/api/notifications/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            endpoint: json.endpoint,
            keys: json.keys,
          }),
        });
      }
    } catch (error) {
      console.error("Push registration failed:", error);
    } finally {
      setLoading(false);
    }
  }

  if (permission === "granted") return null;
  if (permission === "denied") return null;

  return (
    <div className="bg-surface border border-border rounded-2xl p-4 flex items-center justify-between">
      <div>
        <p className="text-sm font-semibold">Get notified when your order is ready</p>
        <p className="text-xs text-muted">Enable push notifications</p>
      </div>
      <Button size="sm" onClick={requestPermission} loading={loading}>
        Enable
      </Button>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add components/notifications/
git commit -m "feat(phase2): notification bell, dropdown, push permission UI components"
```

---

## Task 11: Chat UI Components + Pages

**Files:**
- Create: `components/chat/chat-bubble.tsx`
- Create: `components/chat/chat-input.tsx`
- Create: `components/chat/chat-window.tsx`
- Create: `components/chat/chat-sidebar.tsx`
- Create: `app/(customer)/chat/page.tsx`
- Create: `app/(admin)/chat/page.tsx`

- [ ] **Step 1: Create chat UI components**

Create `components/chat/chat-bubble.tsx`:
```tsx
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";

type ChatBubbleProps = {
  message: {
    text: string;
    sender: { name: string; role: string; avatarUrl: string | null };
    createdAt: string;
  };
  isOwn: boolean;
};

export function ChatBubble({ message, isOwn }: ChatBubbleProps) {
  return (
    <div className={cn("flex gap-2 mb-3", isOwn && "flex-row-reverse")}>
      <Avatar name={message.sender.name} src={message.sender.avatarUrl} size="sm" />
      <div
        className={cn(
          "max-w-[70%] rounded-2xl px-4 py-2.5",
          isOwn
            ? "bg-primary text-white rounded-br-sm"
            : "bg-surface border border-border rounded-bl-sm",
        )}
      >
        <p className="text-sm">{message.text}</p>
        <p
          className={cn(
            "text-xs mt-1",
            isOwn ? "text-white/60" : "text-muted",
          )}
        >
          {new Date(message.createdAt).toLocaleTimeString("en-PH", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      </div>
    </div>
  );
}
```

Create `components/chat/chat-input.tsx`:
```tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

type ChatInputProps = {
  onSend: (text: string) => void;
  disabled?: boolean;
};

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [text, setText] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim());
    setText("");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex gap-2 p-4 border-t border-border bg-surface"
    >
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Type a message..."
        disabled={disabled}
        className="flex-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted outline-none focus:border-primary"
      />
      <Button type="submit" size="sm" disabled={!text.trim() || disabled}>
        Send
      </Button>
    </form>
  );
}
```

Create `components/chat/chat-window.tsx`:
```tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { ChatBubble } from "./chat-bubble";
import { ChatInput } from "./chat-input";
import { usePusherChannel } from "@/modules/notifications/use-pusher";

type ChatWindowProps = {
  conversationId: string;
  currentUserId: string;
};

export function ChatWindow({ conversationId, currentUserId }: ChatWindowProps) {
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`/api/chat/conversations/${conversationId}/messages`)
      .then((r) => r.json())
      .then(setMessages)
      .finally(() => setLoading(false));
  }, [conversationId]);

  usePusherChannel(`chat-${conversationId}`, "new-message", (data: any) => {
    setMessages((prev) => [...prev, data]);
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  async function handleSend(text: string) {
    await fetch(`/api/chat/conversations/${conversationId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
  }

  return (
    <div className="flex flex-col h-full">
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <p className="text-center text-muted py-8">Loading messages...</p>
        ) : messages.length === 0 ? (
          <p className="text-center text-muted py-8">
            No messages yet. Say hello!
          </p>
        ) : (
          messages.map((msg) => (
            <ChatBubble
              key={msg.id}
              message={msg}
              isOwn={msg.senderId === currentUserId}
            />
          ))
        )}
      </div>
      <ChatInput onSend={handleSend} />
    </div>
  );
}
```

Create `components/chat/chat-sidebar.tsx`:
```tsx
"use client";

import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatConversationPreview, getTimeAgo } from "@/modules/chat/conversations";

type Conversation = {
  id: string;
  customer: { name: string; avatarUrl: string | null; email: string };
  unreadByAdmin: number;
  lastMessageAt: string;
  messages: Array<{ text: string }>;
};

type ChatSidebarProps = {
  conversations: Conversation[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

export function ChatSidebar({ conversations, selectedId, onSelect }: ChatSidebarProps) {
  return (
    <div className="w-72 border-r border-border bg-surface overflow-y-auto">
      <div className="p-4 border-b border-border">
        <h2 className="font-heading font-bold">Conversations</h2>
      </div>
      {conversations.length === 0 ? (
        <p className="text-center text-muted py-8 text-sm">No conversations yet</p>
      ) : (
        conversations.map((conv) => (
          <button
            key={conv.id}
            onClick={() => onSelect(conv.id)}
            className={cn(
              "w-full text-left p-3 flex items-start gap-3 hover:bg-surface-hover transition-colors border-b border-border",
              selectedId === conv.id && "bg-primary/5",
            )}
          >
            <Avatar name={conv.customer.name} src={conv.customer.avatarUrl} size="sm" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold truncate">{conv.customer.name}</p>
                <span className="text-xs text-muted">
                  {getTimeAgo(new Date(conv.lastMessageAt))}
                </span>
              </div>
              <p className="text-xs text-muted truncate">
                {conv.messages[0]
                  ? formatConversationPreview(conv.messages[0].text)
                  : "No messages"}
              </p>
            </div>
            {conv.unreadByAdmin > 0 && (
              <Badge variant="primary" className="shrink-0">
                {conv.unreadByAdmin}
              </Badge>
            )}
          </button>
        ))
      )}
    </div>
  );
}
```

- [ ] **Step 2: Create customer chat page**

Create `app/(customer)/chat/page.tsx`:
```tsx
"use client";

import { useState, useEffect } from "react";
import { ChatWindow } from "@/components/chat/chat-window";
import { Card } from "@/components/ui/card";
import { PushPermission } from "@/components/notifications/push-permission";

export default function CustomerChatPage() {
  const [conversation, setConversation] = useState<any>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function init() {
      const [convRes, profileRes] = await Promise.all([
        fetch("/api/chat/conversations"),
        fetch("/api/user/profile"),
      ]);
      const conv = await convRes.json();
      const profile = await profileRes.json();
      setConversation(conv);
      setUserId(profile.id);
      setLoading(false);
    }
    init();
  }, []);

  if (loading) {
    return <p className="text-center text-muted py-12">Loading chat...</p>;
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <h1 className="font-heading font-bold text-3xl">Chat with Us</h1>
      <PushPermission />
      <Card className="h-[500px] overflow-hidden flex flex-col">
        {conversation && userId && (
          <ChatWindow conversationId={conversation.id} currentUserId={userId} />
        )}
      </Card>
    </div>
  );
}
```

- [ ] **Step 3: Create admin chat page**

Create `app/(admin)/chat/page.tsx`:
```tsx
"use client";

import { useState, useEffect } from "react";
import { ChatSidebar } from "@/components/chat/chat-sidebar";
import { ChatWindow } from "@/components/chat/chat-window";
import { Card } from "@/components/ui/card";
import { usePusherChannel } from "@/modules/notifications/use-pusher";

export default function AdminChatPage() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [adminId, setAdminId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchConversations() {
    const res = await fetch("/api/chat/conversations");
    const data = await res.json();
    setConversations(data);
    setLoading(false);
  }

  useEffect(() => {
    fetchConversations();
    fetch("/api/user/profile")
      .then((r) => r.json())
      .then((p) => setAdminId(p.id));
  }, []);

  usePusherChannel("admin-chat", "message-received", () => {
    fetchConversations();
  });

  return (
    <div>
      <h1 className="font-heading font-bold text-3xl mb-6">Customer Chat</h1>
      <Card className="h-[600px] overflow-hidden flex">
        <ChatSidebar
          conversations={conversations}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
        <div className="flex-1">
          {selectedId && adminId ? (
            <ChatWindow conversationId={selectedId} currentUserId={adminId} />
          ) : (
            <div className="flex items-center justify-center h-full text-muted">
              <p>Select a conversation to start chatting</p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
```

- [ ] **Step 4: Add chat link to customer nav and admin sidebar**

Modify `components/layouts/customer-nav.tsx` — add a Chat link after "My Orders":
```tsx
<Link
  href="/chat"
  className={cn(
    "text-sm font-medium transition-colors",
    pathname === "/chat" ? "text-primary" : "text-muted hover:text-foreground",
  )}
>
  Chat
</Link>
```

Modify `components/layouts/admin-sidebar.tsx` — add Chat to NAV_ITEMS after Orders:
```tsx
{ href: "/admin/chat", label: "Chat", icon: "💬" },
```

- [ ] **Step 5: Add NotificationBell to customer nav**

Modify `components/layouts/customer-nav.tsx` — import and add `NotificationBell` before the cart icon for logged-in users:
```tsx
import { NotificationBell } from "@/components/notifications/notification-bell";

// Inside the user section, before the cart link:
<NotificationBell userId={user.id ?? ""} />
```

Note: The `CustomerNav` component needs the user's `id` passed to it. Update the `CustomerNavProps` type to include `id`:
```tsx
type CustomerNavProps = {
  user?: { id?: string; name: string; avatarUrl?: string | null } | null;
  cartCount?: number;
};
```

- [ ] **Step 6: Commit**

```bash
git add components/chat/ app/(customer)/chat/ app/(admin)/chat/ components/layouts/customer-nav.tsx components/layouts/admin-sidebar.tsx
git commit -m "feat(phase2): chat UI, customer/admin chat pages, notification bell in nav"
```

---

## Task 12: Email Hub Admin Dashboard

**Files:**
- Create: `app/(admin)/email/page.tsx`
- Create: `app/(admin)/email/rules/page.tsx`
- Create: `components/email/email-log-table.tsx`
- Create: `components/email/email-rule-form.tsx`
- Create: `components/email/email-stats.tsx`

- [ ] **Step 1: Create email stats component**

Create `components/email/email-stats.tsx`:
```tsx
import { Card } from "@/components/ui/card";

type EmailStatsProps = {
  stats: {
    total: number;
    sent: number;
    held: number;
    blocked: number;
    failed: number;
  };
};

export function EmailStats({ stats }: EmailStatsProps) {
  const items = [
    { label: "Total Emails", value: stats.total, icon: "📧" },
    { label: "Sent", value: stats.sent, icon: "✅" },
    { label: "Held", value: stats.held, icon: "⏸️" },
    { label: "Blocked", value: stats.blocked, icon: "🚫" },
    { label: "Failed", value: stats.failed, icon: "❌" },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
      {items.map((item) => (
        <Card key={item.label} className="p-4 text-center">
          <div className="text-2xl mb-1">{item.icon}</div>
          <p className="text-xs text-muted">{item.label}</p>
          <p className="font-heading font-bold text-xl">{item.value}</p>
        </Card>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Create email log table**

Create `components/email/email-log-table.tsx`:
```tsx
"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import toast from "react-hot-toast";

type EmailLog = {
  id: string;
  toEmail: string;
  templateName: string;
  subject: string;
  status: string;
  category: string;
  sentAt: string | null;
  error: string | null;
  createdAt: string;
  toUser?: { name: string } | null;
};

type EmailLogTableProps = {
  logs: EmailLog[];
  onRefresh: () => void;
};

const STATUS_VARIANT: Record<string, "success" | "warning" | "danger" | "default" | "info"> = {
  SENT: "success",
  HELD: "warning",
  BLOCKED: "danger",
  FAILED: "danger",
  QUEUED: "info",
};

export function EmailLogTable({ logs, onRefresh }: EmailLogTableProps) {
  const [releasing, setReleasing] = useState<string | null>(null);

  async function handleRelease(id: string) {
    setReleasing(id);
    try {
      const res = await fetch("/api/email/release", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailLogIds: [id] }),
      });
      if (!res.ok) throw new Error();
      toast.success("Email released and sent!");
      onRefresh();
    } catch {
      toast.error("Failed to release email");
    } finally {
      setReleasing(null);
    }
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-muted">
            <th className="pb-3 font-medium">Recipient</th>
            <th className="pb-3 font-medium">Template</th>
            <th className="pb-3 font-medium">Subject</th>
            <th className="pb-3 font-medium">Category</th>
            <th className="pb-3 font-medium">Status</th>
            <th className="pb-3 font-medium">Date</th>
            <th className="pb-3 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => (
            <tr key={log.id} className="border-b border-border">
              <td className="py-3">
                <p className="font-medium">{log.toUser?.name ?? log.toEmail}</p>
                <p className="text-xs text-muted">{log.toEmail}</p>
              </td>
              <td className="py-3 font-mono text-xs">{log.templateName}</td>
              <td className="py-3 max-w-[200px] truncate">{log.subject}</td>
              <td className="py-3">
                <Badge variant="info">{log.category}</Badge>
              </td>
              <td className="py-3">
                <Badge variant={STATUS_VARIANT[log.status] ?? "default"}>
                  {log.status}
                </Badge>
              </td>
              <td className="py-3 text-xs text-muted">
                {formatDate(log.createdAt)}
              </td>
              <td className="py-3">
                {log.status === "HELD" && (
                  <Button
                    size="sm"
                    variant="outline"
                    loading={releasing === log.id}
                    onClick={() => handleRelease(log.id)}
                  >
                    Release
                  </Button>
                )}
                {log.status === "FAILED" && log.error && (
                  <span className="text-xs text-error" title={log.error}>
                    Error
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 3: Create email rule form**

Create `components/email/email-rule-form.tsx`:
```tsx
"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EMAIL_CATEGORIES } from "@/lib/constants";
import toast from "react-hot-toast";

type EmailRuleFormProps = {
  onCreated: () => void;
};

export function EmailRuleForm({ onCreated }: EmailRuleFormProps) {
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    const form = new FormData(e.currentTarget);
    const type = form.get("type") as string;

    const data: any = { type, active: true };

    if (type === "BLOCK_EMAIL") {
      data.targetEmail = form.get("targetEmail");
    } else if (type === "BLOCK_CATEGORY") {
      data.targetCategory = form.get("targetCategory");
    } else if (type === "HOLD_USER") {
      data.targetEmail = form.get("targetEmail");
    }

    try {
      const res = await fetch("/api/email/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error();
      toast.success("Rule created!");
      onCreated();
      (e.target as HTMLFormElement).reset();
    } catch {
      toast.error("Failed to create rule");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="p-4">
      <h3 className="font-heading font-bold mb-3">Add Email Rule</h3>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="text-sm font-medium block mb-1">Rule Type</label>
          <select
            name="type"
            required
            className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-primary"
          >
            <option value="BLOCK_EMAIL">Block Email Address</option>
            <option value="BLOCK_CATEGORY">Block Category</option>
            <option value="HOLD_USER">Hold User Emails</option>
            <option value="HOLD_ALL">Hold All Emails</option>
          </select>
        </div>
        <Input label="Target Email (for BLOCK_EMAIL / HOLD_USER)" name="targetEmail" />
        <div>
          <label className="text-sm font-medium block mb-1">
            Target Category (for BLOCK_CATEGORY)
          </label>
          <select
            name="targetCategory"
            className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-primary"
          >
            <option value="">-- Select --</option>
            {EMAIL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" loading={loading} className="w-full">
          Create Rule
        </Button>
      </form>
    </Card>
  );
}
```

- [ ] **Step 4: Create Email Hub dashboard page**

Create `app/(admin)/email/page.tsx`:
```tsx
"use client";

import { useState, useEffect } from "react";
import { EmailStats } from "@/components/email/email-stats";
import { EmailLogTable } from "@/components/email/email-log-table";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function EmailHubPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [stats, setStats] = useState({ total: 0, sent: 0, held: 0, blocked: 0, failed: 0 });
  const [filter, setFilter] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchLogs() {
    const url = filter
      ? `/api/email/logs?status=${filter}`
      : "/api/email/logs";
    const res = await fetch(url);
    const data = await res.json();
    setLogs(data.logs ?? []);

    // Calculate stats from all logs
    const allRes = await fetch("/api/email/logs");
    const allData = await allRes.json();
    const allLogs = allData.logs ?? [];
    setStats({
      total: allData.total ?? 0,
      sent: allLogs.filter((l: any) => l.status === "SENT").length,
      held: allLogs.filter((l: any) => l.status === "HELD").length,
      blocked: allLogs.filter((l: any) => l.status === "BLOCKED").length,
      failed: allLogs.filter((l: any) => l.status === "FAILED").length,
    });

    setLoading(false);
  }

  useEffect(() => {
    fetchLogs();
  }, [filter]);

  const statuses = [null, "SENT", "HELD", "BLOCKED", "FAILED", "QUEUED"];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-heading font-bold text-3xl">Email Hub</h1>
        <Link href="/admin/email/rules">
          <Button variant="outline">Manage Rules</Button>
        </Link>
      </div>

      <EmailStats stats={stats} />

      <div className="flex gap-2 mt-6 mb-4">
        {statuses.map((s) => (
          <button
            key={s ?? "all"}
            onClick={() => setFilter(s)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
              filter === s
                ? "bg-primary text-white"
                : "bg-surface border border-border text-muted hover:text-foreground"
            }`}
          >
            {s ?? "All"}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-muted">Loading emails...</p>
      ) : (
        <EmailLogTable logs={logs} onRefresh={fetchLogs} />
      )}
    </div>
  );
}
```

- [ ] **Step 5: Create email rules page**

Create `app/(admin)/email/rules/page.tsx`:
```tsx
"use client";

import { useState, useEffect } from "react";
import { EmailRuleForm } from "@/components/email/email-rule-form";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import toast from "react-hot-toast";

export default function EmailRulesPage() {
  const [rules, setRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchRules() {
    const res = await fetch("/api/email/rules");
    const data = await res.json();
    setRules(data);
    setLoading(false);
  }

  useEffect(() => {
    fetchRules();
  }, []);

  async function handleDelete(id: string) {
    try {
      await fetch(`/api/email/rules?id=${id}`, { method: "DELETE" });
      toast.success("Rule deleted");
      fetchRules();
    } catch {
      toast.error("Failed to delete rule");
    }
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="font-heading font-bold text-3xl mb-6">Email Rules</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <EmailRuleForm onCreated={fetchRules} />

        <div>
          <h2 className="font-heading font-bold text-lg mb-3">Active Rules</h2>
          {loading ? (
            <p className="text-muted">Loading...</p>
          ) : rules.length === 0 ? (
            <Card className="p-6 text-center text-muted">
              No email rules configured
            </Card>
          ) : (
            <div className="space-y-2">
              {rules.map((rule) => (
                <Card key={rule.id} className="p-3 flex items-center justify-between">
                  <div>
                    <Badge variant={rule.active ? "primary" : "default"}>
                      {rule.type}
                    </Badge>
                    <p className="text-sm text-muted mt-1">
                      {rule.targetEmail ??
                        rule.targetCategory ??
                        rule.targetUser?.name ??
                        "All emails"}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => handleDelete(rule.id)}
                  >
                    Delete
                  </Button>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Add Email Hub to admin sidebar**

Modify `components/layouts/admin-sidebar.tsx` — add Email Hub to NAV_ITEMS:
```tsx
{ href: "/admin/email", label: "Email Hub", icon: "📧" },
```

- [ ] **Step 7: Commit**

```bash
git add components/email/ app/(admin)/email/ components/layouts/admin-sidebar.tsx
git commit -m "feat(phase2): email hub admin dashboard with logs, stats, rules management"
```

---

## Task 13: Run All Tests & Final Verification

- [ ] **Step 1: Run all tests**

```bash
npx vitest run
```

Expected: All tests pass (Phase 1 tests: 39 + Phase 2 tests: email rules 7, templates 4, chat conversations 4 = ~54 total).

- [ ] **Step 2: Run linter**

```bash
npm run lint
```

Fix any errors.

- [ ] **Step 3: Verify Prisma schema**

```bash
npx prisma validate
npx prisma generate
```

- [ ] **Step 4: Commit any fixes**

```bash
git add -A
git commit -m "feat(phase2): Phase 2 complete — email hub, chat, notifications, Inngest"
```

---

## Summary

**13 tasks** covering the complete Phase 2 Communication & Email system:

| # | Task | What it builds |
|---|------|---------------|
| 1 | Dependencies | React Email, Inngest, nodemailer, web-push |
| 2 | Database Schema | 6 new models (EmailLog, EmailRule, Conversation, ChatMessage, Notification, PushSubscription) |
| 3 | Email Rules Engine | Block/hold rules with priority (7 tests) |
| 4 | React Email Templates | 5 templates: welcome, verification, order confirm, ready, cancelled |
| 5 | Email Send Module | SendGrid SMTP, rules check before send, template registry (4 tests) |
| 6 | Inngest Setup | Event-driven email send, order lifecycle events (created/ready/cancelled) |
| 7 | Email Hub API | Logs, rules CRUD, release held emails, manual send |
| 8 | Chat Module | Conversations, real-time messages via Pusher (4 tests) |
| 9 | Web Push + In-App | Push subscriptions, service worker, in-app notification CRUD |
| 10 | Notification UI | Bell with unread count, dropdown, push permission request |
| 11 | Chat UI + Pages | Chat bubbles, input, window, sidebar; customer and admin chat pages |
| 12 | Email Hub Dashboard | Admin email log table, stats, rule management, filter by status |
| 13 | Final Verification | Tests, lint, prisma validate |
