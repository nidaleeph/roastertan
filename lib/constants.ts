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

export const EXPENSE_TYPE = {
  INGREDIENT: "INGREDIENT",
  GAS: "GAS",
  MISC: "MISC",
} as const;

export type ExpenseType = (typeof EXPENSE_TYPE)[keyof typeof EXPENSE_TYPE];
