type TemplateRegistryEntry = {
  subject: string | ((...args: any[]) => string);
  category: string;
  component: string;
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
  "review-request": {
    subject: "How was your meal? 🍽",
    category: "review",
    component: "emails/review-request",
  },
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
};

export function getTemplate(name: string): TemplateRegistryEntry | undefined {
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
