# Cloud Canteen — Full Design Specification

**Date:** 2026-03-27
**Status:** Approved
**Platform:** Single-business cloud canteen for selling ready-to-eat meals in the Philippines

---

## 1. Project Overview

A cloud canteen platform for a single Philippine food business selling ready-to-eat meals (3–5 dishes daily with rice and soft-boiled egg included). Mobile-first, pickup-only ordering with loyalty tracking, real-time order updates, and a full admin dashboard.

### Business Context

- Single owner/operator (not multi-vendor SaaS — but architected to scale later)
- Philippines-based, customers pay via GCash (personal account) or cash on pickup
- No DTI/SEC business registration yet — automated payment gateway (PayMongo) deferred to later phase
- Operating days: Monday–Saturday

---

## 2. Architecture: Modular Monolith

Single Next.js 16 application deployed on Vercel. Internally organized into strict modules with clear boundaries. Each module owns its own business logic, validation, and data access.

### System Layers

```
┌──────────────────────────────────────────────────────────────┐
│                   Next.js 16 App (Vercel)                    │
├─────────────────────────────┬────────────────────────────────┤
│      Customer App           │        Admin Dashboard         │
│  - Landing / Public Menu    │  - Orders + Kitchen Display    │
│  - Menu + Cart + Checkout   │  - Menu + Schedule Management  │
│  - Dashboard (Orders, etc.) │  - Email Hub                   │
│  - Reviews + Comments + Chat│  - Analytics + Expenses        │
│  - Profile + Settings       │  - Promos, Vouchers, Loyalty   │
│                             │  - Moderation + Activity Log   │
│                             │  - System Config               │
├─────────────────────────────┴────────────────────────────────┤
│              Backend Modules (API Routes + Server Actions)    │
│  AUTH | ORDERING | MENU | PAYMENT | EMAIL HUB | LOYALTY      │
│  SOCIAL | ANALYTICS | NOTIFICATIONS | STORAGE                │
├──────────────────────────────────────────────────────────────┤
│                    Infrastructure                            │
│  PostgreSQL (Neon) | Cloudflare R2 | Inngest | Pusher        │
│  SendGrid (SMTP relay) | Web Push API                        │
├──────────────────────────────────────────────────────────────┤
│              Prisma ORM — Single Schema, Module-Scoped       │
└──────────────────────────────────────────────────────────────┘
```

---

## 3. Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Framework | Next.js 16 (App Router, Server Components, Server Actions) | Full-stack framework |
| UI | Tailwind CSS v4 + Framer Motion + Radix UI | Styling, animations, accessible primitives |
| Database | PostgreSQL on Neon Cloud via Prisma ORM | Data persistence |
| Auth | NextAuth.js | Google OAuth + email/password |
| File Storage | Cloudflare R2 | Dish images, profile photos, review photos, payment screenshots |
| Real-time | Pusher Channels | Order status updates, chat, live notifications |
| Email | React Email (templates) + SendGrid (SMTP relay only) | All email templates built in-house |
| Job Queue | Inngest | Email sending, loyalty calcs, menu scheduling, payment reminders |
| QR Codes | `qrcode` library (generation) + browser Camera API (scanning) | Order QR for pickup, GCash QR display |
| Web Push | Web Push API + Service Worker | Free push notifications |
| PDF | `@react-pdf/renderer` | Receipt/invoice downloads |
| Charts | Recharts | Admin analytics dashboards |
| Fonts | Poppins (headings) + Geist Sans (body) | Typography |

---

## 4. Folder Structure

```
app/
  (public)/               → Landing page, public menu (SEO), QR walk-in ordering
  (auth)/                 → Login, register, verify email
  (customer)/             → Dashboard, orders, favorites, reviews, chat, profile
  (admin)/                → All admin pages
  api/                    → API routes grouped by module

modules/
  auth/                   → Auth logic, session helpers, Google OAuth
  ordering/               → Cart, checkout, order status, queue, repeat orders
  menu/                   → Dishes, scheduling, availability, limits, voting
  payment/                → QR generation, screenshot upload, verification, cash pickup
  email/                  → React Email templates, rules engine, send log, holds
  loyalty/                → Points, streaks, vouchers, promos, referrals
  social/                 → Reviews, comments, chat, moderation
  analytics/              → Sales, expenses, activity log, data export
  notifications/          → Pusher events, web push, announcements
  storage/                → R2 upload/download helpers, presigned URLs

prisma/
  schema.prisma           → Single schema, all models

components/
  ui/                     → Shared UI primitives (buttons, modals, inputs)
  layouts/                → Page layouts, nav, sidebar
  animations/             → Framer Motion wrappers

emails/                   → React Email template components
  registration.tsx
  verification.tsx
  order-confirmation.tsx
  order-ready.tsx
  invoice.tsx
  review-request.tsx
  promo-notification.tsx
  referral-invite.tsx
```

---

## 5. User Roles

### Customer
- Register/login (Google OAuth or email/password)
- Automatic account creation on Google login
- View daily menu and place orders (pickup only)
- Pay via GCash QR screenshot upload or cash on pickup
- Track order status in real-time
- Receive QR code for pickup identification
- Apply vouchers and promos
- View loyalty progress
- Leave verified-purchase reviews (star rating + 1 photo)
- Comment on any dish (pre-moderated)
- Chat with admin (customer support)
- Vote on dish suggestions
- Favorite dishes, repeat past orders
- Share dishes to social media
- Download PDF receipts
- Manage profile (photo, settings, dark mode)
- Receive web push notifications + email notifications

### Admin
- Manage menu/dishes (CRUD, images, tags, dietary info)
- Schedule menus in advance (publish date)
- Set order limits per dish per day
- Set operating hours, close days, maintenance mode
- Post announcement banners
- Track and manage all orders in real-time
- Kitchen display view (live order feed)
- Verify GCash screenshot payments
- Scan QR codes for cash-on-pickup orders
- Handle refund/cancellation requests
- Manage vouchers and promos
- Configure loyalty rules
- Moderate comments (approve/reject)
- Chat with customers (support)
- Email Hub: view all sent/queued/held/blocked emails
- Email Hub: create rules (block email, block category, hold user)
- Email Hub: manually release held emails
- Track expenses (ingredients, gas, misc)
- View analytics (sales, revenue, top dishes, loyalty usage)
- Export data to CSV/Excel
- View admin activity log
- Manage referral system
- System configuration (pricing, business days, payment settings)

---

## 6. Database Schema (19 Models)

### Core Models

**User**
- id (String, CUID2, @id)
- name (String)
- email (String, @unique)
- phone (String?)
- avatarUrl (String?, R2)
- authType (Enum: GOOGLE | EMAIL)
- emailVerified (Boolean)
- role (Enum: CUSTOMER | ADMIN)
- referralCode (String, @unique, auto-generated)
- referredBy (String?, referral code of referrer)
- darkMode (Boolean, default false)
- createdAt (DateTime)
- Relations: orders, reviews, comments, conversations, favorites, loyalty, notifications, votes

**Dish**
- id (String, CUID2, @id)
- name (String)
- description (String)
- imageUrl (String, R2)
- price (Decimal)
- costPrice (Decimal)
- ingredients (String)
- tags (String[], e.g. halal, spicy, vegetarian, contains-nuts)
- orderLimit (Int?, per-day cap)
- available (Boolean)
- createdAt (DateTime)
- Relations: orderItems, reviews, comments, menuSchedules, votes, favorites

**Order**
- id (String, CUID2, @id)
- userId (→ User)
- orderNumber (String, @unique, human-readable)
- qrCode (String, @unique, for pickup scanning)
- totalPrice (Decimal)
- discountApplied (Decimal?)
- status (Enum: PENDING → PREPARING → READY → COMPLETED → CANCELLED)
- paymentMethod (Enum: GCASH | CASH_ON_PICKUP)
- paymentStatus (Enum: PENDING | VERIFIED | FAILED)
- screenshotUrl (String?, R2, for GCash proof)
- pickupTime (DateTime)
- isAdvanceOrder (Boolean)
- voucherId (→ Voucher?)
- cancellationReason (String?)
- refundStatus (Enum: NONE | REQUESTED | APPROVED | DENIED)
- createdAt (DateTime)
- Relations: orderItems, user, voucher

**OrderItem**
- id (String, CUID2, @id)
- orderId (→ Order)
- dishId (→ Dish)
- quantity (Int)
- unitPrice (Decimal)

**MenuSchedule**
- id (String, CUID2, @id)
- dishId (→ Dish)
- date (DateTime)
- published (Boolean)
- orderLimit (Int?, overrides dish default for this date)
- orderCount (Int, default 0)

**BusinessConfig** (single-row settings table)
- id (String, CUID2, @id)
- businessName (String)
- openDays (String[], e.g. MON, TUE, WED, THU, FRI, SAT)
- openTime (String, e.g. "08:00")
- closeTime (String, e.g. "18:00")
- gcashQrUrl (String, R2)
- gcashNumber (String)
- maintenanceMode (Boolean)
- announcementText (String?)
- announcementActive (Boolean)

### Social Models

**Review** (verified purchase only)
- id (String, CUID2, @id)
- userId (→ User)
- dishId (→ Dish)
- orderId (→ Order, proves purchase)
- rating (Int, 1-5)
- text (String)
- photoUrl (String?, R2)
- createdAt (DateTime)

**Comment** (pre-moderated, open to all logged-in users)
- id (String, CUID2, @id)
- userId (→ User)
- dishId (→ Dish)
- text (String)
- status (Enum: PENDING | APPROVED | REJECTED)
- createdAt (DateTime)

**Conversation** (customer ↔ admin chat)
- id (String, CUID2, @id)
- customerId (→ User)
- lastMessageAt (DateTime)
- unreadByAdmin (Int)
- unreadByCustomer (Int)
- createdAt (DateTime)
- Relations: messages

**ChatMessage**
- id (String, CUID2, @id)
- conversationId (→ Conversation)
- senderId (→ User)
- text (String)
- read (Boolean)
- createdAt (DateTime)

**DishVote**
- id (String, CUID2, @id)
- userId (→ User)
- dishId (→ Dish)
- createdAt (DateTime)
- Unique constraint: userId + dishId (one vote per user per dish)

**Favorite**
- id (String, CUID2, @id)
- userId (→ User)
- dishId (→ Dish)
- createdAt (DateTime)
- Unique constraint: userId + dishId (one favorite per user per dish)

### Loyalty Models

**Loyalty** (one per user)
- id (String, CUID2, @id)
- userId (→ User, @unique)
- totalOrders (Int)
- weeklyOrders (Int)
- consecutiveDays (Int)
- lastOrderDate (DateTime?)
- weekResetDate (DateTime)
- freeMealsClaimed (Int)

**Voucher**
- id (String, CUID2, @id)
- code (String, @unique)
- type (Enum: FIRST_ORDER | 5TH_ORDER | STREAK | REFERRAL | CUSTOM)
- discountPercent (Int?)
- discountAmount (Decimal?)
- freeMeal (Boolean)
- maxUses (Int?)
- usedCount (Int, default 0)
- userId (→ User?, for personal vouchers)
- expiresAt (DateTime?)
- active (Boolean)

### Operations Models

**EmailLog**
- id (String, CUID2, @id)
- toEmail (String)
- toUserId (→ User?)
- templateName (String)
- subject (String)
- status (Enum: QUEUED | HELD | SENT | FAILED | BLOCKED)
- category (String, e.g. auth, order, promo, review, system)
- sentAt (DateTime?)
- error (String?)
- createdAt (DateTime)

**EmailRule**
- id (String, CUID2, @id)
- type (Enum: BLOCK_EMAIL | BLOCK_CATEGORY | HOLD_ALL | HOLD_USER)
- targetEmail (String?)
- targetUserId (→ User?)
- targetCategory (String?)
- active (Boolean)
- createdAt (DateTime)

**Expense**
- id (String, CUID2, @id)
- type (Enum: INGREDIENT | GAS | MISC)
- description (String)
- amount (Decimal)
- date (DateTime)
- notes (String?)

**AdminActivityLog**
- id (String, CUID2, @id)
- adminId (→ User)
- action (String, e.g. "verified_payment", "approved_comment")
- entityType (String, e.g. "Order", "Comment")
- entityId (String)
- details (Json?)
- createdAt (DateTime)

**Notification**
- id (String, CUID2, @id)
- userId (→ User)
- type (Enum: ORDER | PROMO | CHAT | SYSTEM)
- title (String)
- message (String)
- read (Boolean)
- link (String?)
- createdAt (DateTime)

---

## 7. Key Feature Flows

### A. Payment Flow

**GCash (Screenshot Verification):**
1. Customer selects "GCash" at checkout
2. Shown the business GCash QR code (from BusinessConfig, stored in R2)
3. Customer pays on their GCash app, uploads screenshot as proof (R2)
4. Order created: status PENDING, paymentStatus PENDING
5. Admin sees pending payment in dashboard → verifies or rejects screenshot
6. On verify: paymentStatus → VERIFIED, order status → PREPARING
7. Inngest sends confirmation email with detailed invoice

**Cash on Pickup:**
1. Customer selects "Cash on Pickup" at checkout
2. Order created: status PREPARING (no upfront payment needed), paymentStatus PENDING
3. Customer receives unique QR code (displayed on screen + sent via email)
4. Customer arrives at pickup location, shows QR code
5. Admin scans QR code via browser camera → confirms identity + collects cash
6. paymentStatus → VERIFIED, order status → COMPLETED

**Refund/Cancellation:**
1. Customer requests cancellation
2. If status is PENDING: auto-cancel, no refund needed
3. If status is PREPARING: admin reviews → approve or deny
4. If GCash payment was made and cancellation approved: admin refunds manually via GCash (no API)
5. refundStatus tracks the flow: NONE → REQUESTED → APPROVED/DENIED
6. All cancellations logged for analytics

### B. Email Hub Flow

1. Any system event triggers an email (order placed, review approved, promo, etc.)
2. Inngest receives the event → checks EmailRule table:
   - Is recipient email BLOCKED? → log as BLOCKED, stop
   - Is email category HELD? → log as HELD, stop
   - Is this specific user HELD? → log as HELD, stop
3. If no rules block: render React Email template → send via SendGrid SMTP
4. Log result: SENT (with sentAt) or FAILED (with error message)
5. Admin dashboard shows all emails with filtering by category, user, status
6. Admin can release held emails individually or in bulk
7. Admin can create/edit/delete rules

**Email Templates (all custom React Email):**
- Registration welcome
- Email verification
- Order confirmation + invoice
- Order ready for pickup
- Order cancelled/refunded
- Review request (after order completed)
- Promo/voucher notification
- Referral invite
- Loyalty milestone (5th order, streak reward)

### C. Loyalty & Promo Flow

1. Order completed → Inngest event: `order.completed`
2. Loyalty module processes:
   - Increment totalOrders, weeklyOrders
   - Check consecutive days (Mon–Fri streak tracking)
   - Every 5th order → auto-generate 10% discount voucher
   - 5 consecutive weekdays → auto-generate free meal voucher
3. Weekly reset: Inngest cron job every Monday resets weeklyOrders and consecutiveDays
4. First-time user: auto-generate 20% first-order voucher on registration
5. Referral: when referred user completes first order → both referrer and referee get a voucher
6. Visual loyalty progress shown on customer dashboard

### D. Review & Comment Flow

**Reviews (verified purchase only):**
1. Order status reaches COMPLETED → "Leave a review" button appears for that order
2. Customer writes text + selects star rating (1-5) + optionally uploads 1 photo (R2)
3. Review posts immediately (no moderation — verified purchase)
4. Dish average rating recalculated
5. Inngest sends "thanks for your review" email

**Comments (open, pre-moderated):**
1. Any logged-in user can write a comment on any dish
2. Comment saved with status: PENDING
3. Admin sees pending comments in moderation queue
4. Admin approves or rejects
5. Approved comments appear publicly on dish page

### E. Chat Flow

1. Customer opens chat → creates or resumes Conversation
2. Messages sent in real-time via Pusher
3. Admin sees all conversations in dashboard, sorted by most recent
4. Unread counts tracked per conversation (unreadByAdmin, unreadByCustomer)
5. Admin can respond to multiple conversations

### F. Order Queue & Wait Time

1. When customer places order, they see their position in queue
2. Estimated wait time calculated: (orders ahead × average prep time)
3. Average prep time derived from historical order completion data
4. Updates in real-time via Pusher as orders complete

### G. Advance Ordering

1. Customer can order for a future date (e.g., tonight for tomorrow)
2. Only available dates with published MenuSchedules are shown
3. isAdvanceOrder flagged on the order
4. Admin sees advance orders separately in dashboard

### H. QR Walk-in Ordering

1. Physical QR code displayed at canteen location
2. Customer scans → opens public menu in browser
3. Can browse, order, and pay without prior registration
4. Prompted to create account for loyalty tracking (optional)

---

## 8. UI/UX Design

### Design Direction: Filipino Street Food Vibe

**Color Palette:**
- Primary: #FF6B35 (vibrant orange)
- Secondary: #FFD166 (golden yellow)
- Accent: #06D6A0 (fresh green)
- Info: #118AB2 (ocean blue)
- Dark base: #073B4C (deep navy)

**Dark Mode Palette:**
- Background: #051520
- Surface: #0a2030
- Border: #0d3a50
- Text: #e0e0e0
- Accent colors remain the same but slightly desaturated

**Typography:**
- Headings: Poppins (bold, playful)
- Body: Geist Sans (clean, readable)
- Monospace: Geist Mono (order numbers, codes)

**Animation Style (Framer Motion):**
- Page transitions: bouncy slide-in
- Menu cards: staggered fade-up with spring physics
- Hover effects: playful scale + wobble
- Order placed: confetti burst animation
- Loyalty milestone reached: celebration animation
- Cart: smooth drawer slide from right
- Notifications: slide-down with bounce
- Loading states: skeleton with shimmer
- Number counters: animated count-up

**Design Principles:**
- Mobile-first, responsive
- Food photos are the hero — large, vibrant dish images
- Loyalty and promo progress visually prominent
- Accessible (Radix UI primitives, proper contrast ratios)
- Dark mode toggle in profile settings (persisted in User.darkMode)

---

## 9. Phasing Strategy

Each phase delivers a usable product.

### Phase 1 — Core Platform (Foundation)
- Auth (Google OAuth + email/password via NextAuth.js)
- Menu display (daily dishes, images, availability, dietary tags, order limits)
- Cart + Checkout
- Payment (GCash QR + screenshot upload + Cash on Pickup with QR code)
- Basic order tracking (status updates via Pusher)
- Customer dashboard (orders, profile with photo)
- Admin dashboard (orders, menu management, payment verification, QR scanning)
- R2 image uploads (dishes, profiles, payment screenshots)
- Dark mode
- Public menu page (SEO, no login required)
- Maintenance mode toggle
- Announcement banner
- BusinessConfig settings

### Phase 2 — Communication & Email
- Email template system (React Email — all templates listed in section 7B)
- Email Hub admin dashboard (send log, rules, holds, blocking)
- Inngest integration (email queue, background jobs)
- Customer support chat (customer ↔ admin, real-time via Pusher)
- Web push notifications ("your order is ready")
- Notification center (in-app)

### Phase 3 — Social & Engagement
- Star review system (verified purchase + 1 photo upload via R2)
- Public comments on dishes (with pre-moderation)
- Favorites
- Repeat order shortcut
- Dish voting / suggestions
- Social sharing (Facebook, Instagram)
- Referral system (invite code, voucher reward for both parties)

### Phase 4 — Loyalty & Promos
- Loyalty engine (5th order discount, consecutive day streaks, weekly reset via Inngest cron)
- First-order 20% discount (auto-voucher on registration)
- Voucher system (create, track, redeem — personal and global vouchers)
- Promo management in admin dashboard
- Loyalty progress visualization on customer dashboard

### Phase 5 — Analytics & Operations
- Sales/revenue dashboards (Recharts)
- Expense tracker (ingredients, gas, misc)
- Cost vs revenue comparison reports
- Admin activity log
- Order queue / wait time estimates
- Kitchen display view (live order feed for cooking staff)
- Scheduled menu publishing (set next week's menu, auto-publish)
- PDF receipt/invoice download
- Data export (CSV/Excel for orders, sales, expenses)
- Advance ordering (order tonight for tomorrow)

### Phase 6 — Scale-Ready
- PayMongo integration (GCash, Maya, cards — when DTI registered)
- QR code walk-in ordering (physical QR at canteen location)
- Performance optimization (caching, image optimization)
- Future: delivery integration, SMS notifications, multi-language

---

## 10. Infrastructure & Services

| Service | Purpose | Tier |
|---------|---------|------|
| Vercel | Hosting (Next.js) | Free/Pro |
| Neon Cloud | PostgreSQL database | Free tier (0.5 GB) |
| Cloudflare R2 | Image/file storage | Free tier (10 GB) |
| Inngest | Background jobs & queues | Free tier (25K events/mo) |
| Pusher | Real-time WebSocket channels | Free tier (200K messages/day) |
| SendGrid | SMTP email relay | Free tier (100 emails/day) |
| Google Cloud | OAuth credentials | Free |

### Cost Estimate (MVP)
All services have free tiers that cover early usage. Estimated monthly cost at launch: **$0–$5/month**. Scales with usage.

---

## 11. Security Considerations

- All file uploads via presigned R2 URLs (never through the server)
- Image uploads validated for type and size (max 5MB)
- Payment screenshots reviewed by admin before order proceeds
- CSRF protection via Next.js Server Actions
- Rate limiting on auth endpoints
- Input sanitization on all user-generated content (reviews, comments, chat)
- Admin routes protected by role-based middleware
- Sensitive data (payment screenshots) only visible to admin
- Environment variables for all API keys and secrets
