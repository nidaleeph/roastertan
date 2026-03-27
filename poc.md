Cloud Canteen Website – Full Specification PoC (Updated with Promos)
1️⃣ Project Overview

A cloud canteen platform for selling ready-to-eat meals with:

3–5 dishes daily with rice and soft-boiled egg included
Direct local ordering with loyalty tracking
Customer and admin dashboards
Voucher, loyalty, and promo system
Online payments (GCash, PayMaya, optional Stripe)
Mobile-first design
2️⃣ Technology Stack
Layer Technology
Frontend Next.js (React), TailwindCSS, Framer Motion
Backend Next.js API routes / Node + Express, Prisma ORM
Database PostgreSQL (Neon Cloud)
Real-time Pusher / Ably (order tracking & notifications)
Auth Google OAuth + optional email/password registration
Payments GCash, PayMaya (local), optional Stripe/PayPal fallback
Email SendGrid (verification, order confirmation, promo emails)
Hosting Vercel
Version Control Git / GitHub
3️⃣ User Roles
Customer
Register/login (Google OAuth or manual email)
Automatic account creation on Google login
View daily menu and place orders (pickup)
Track order status in real-time
Apply vouchers / promos
View loyalty progress
Manage profile & payment methods
Admin
Manage menu/dishes
Track orders & analytics in real-time
Manage vouchers & promos
Track expenses (ingredients, gas, misc)
Configure system (pricing, loyalty rules, business days)
4️⃣ Customer Features
A. Authentication & Profile
Google OAuth → auto-create account
Manual registration → email verification via SendGrid
Profile page: name, email, phone, order history, loyalty progress
B. Menu & Ordering
Daily menu (3–5 dishes) with image, ingredients, price
Bowl counter + quantity selector
Soft-boiled egg + rice included
Real-time availability (sold out items)
Pickup time selection (Monday–Saturday)
Apply vouchers and discounts automatically
C. Loyalty & Promo System (Updated)
First-time registration → 20% discount on first order
Every 5th order → 10% discount voucher applied to next order
Consecutive daily orders (Monday–Friday) → 1 free meal voucher on next order
Loyalty and free meal system resets every Monday
Visual progress shown on customer dashboard
D. Payment Integration
GCash / PayMaya (Philippines local payment)
Optional Stripe / PayPal for fallback
Generate transaction ID and confirmation email via SendGrid
E. Order Tracking
Real-time: Preparing → Ready for Pickup → Completed
Push notifications via Pusher
F. Customer Dashboard
Orders & status
Loyalty & promo tracking
Applied vouchers & balance
Profile & account settings
5️⃣ Admin Features
A. Dashboard
Total sales, orders, revenue graphs
Orders by status
Top-selling dishes
Loyalty & promo usage tracking
Expense tracking (ingredients, gas, misc)
B. Menu Management
Add / edit / delete dishes
Upload images
Set price, portion, availability
Track ingredient cost
C. Order Management
View all orders real-time
Update status → triggers Pusher notifications
Assign pickup/delivery details
D. Voucher & Promo Management
Create voucher codes
Set rules: discount %, loyalty points, max usage
Track redemptions
E. System Configuration
Business days: Monday–Saturday
Bowl price, loyalty rules, promo settings
Payment gateway settings
Email & notification settings
F. Expense Tracker
Add daily expense items
Generate weekly/monthly reports
Compare cost vs revenue
6️⃣ Real-Time Features
Orders updated immediately on customer/admin dashboards
Stock / availability updates in real-time
Loyalty progress updates live

Tech: Pusher + Prisma subscriptions / WebSockets

7️⃣ Database Schema (Updated)
Tables
Users: id, name, email, phone, auth_type, created_at
Dishes: id, name, image_url, description, price, cost, availability, created_at
Orders: id, user_id, total_price, status, pickup_time, payment_status, created_at
OrderItems: id, order_id, dish_id, quantity, price
Vouchers: id, code, discount_percentage, usage_limit, active
Loyalty: id, user_id, bowls_bought, consecutive_days, free_bowl_claimed, last_purchase_date
Expenses: id, type, amount, date, notes
Promotions: id, type (first_order / 5th_order / consecutive / custom), value, description, active
8️⃣ Frontend Pages & Components
Landing Page: Hero section, featured dishes, login/register CTA
Menu Page: Daily dishes, images, add to cart
Cart Page: Show bowls, apply vouchers, checkout
Checkout/Payment Page: Payment selection & confirmation
Customer Dashboard: Orders, loyalty progress, vouchers, profile
Admin Dashboard: Orders, analytics, dishes, vouchers, expenses
Login/Register: Google OAuth + manual form

UI/UX Notes:

Mobile-first, responsive
Smooth animations via Framer Motion
Loyalty & promo progress visually clear
9️⃣ Payment & Email System
Payment gateways: GCash API, PayMaya Checkout API, optional Stripe
SendGrid: Email verification, order confirmation, promo/voucher notifications
10️⃣ Project Deployment
Frontend & backend: Next.js on Vercel
Database: PostgreSQL (Neon Cloud)
Real-time: Pusher channels
Monitoring: Basic admin dashboard analytics + optional Google Analytics
11️⃣ MVP Scope
Daily menu (3–5 dishes)
Login via Google
Place order with pickup & payment
Customer dashboard with loyalty/progress tracking
Admin dashboard with orders & dish management
Voucher / promo system
Real-time order tracking

Future Enhancements:

Delivery integration (Grab, etc.)
More detailed expense tracking
SMS notifications
Multi-language support
