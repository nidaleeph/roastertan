import { inngest } from "../client";

export const onOrderCreated = inngest.createFunction(
  { id: "on-order-created", name: "Handle Order Created" },
  { event: "order/created" },
  async ({ event, step }) => {
    const { orderId, userId, userEmail, userName, orderNumber, items, totalPrice, paymentMethod, pickupTime } = event.data;
    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

    await step.sendEvent("send-order-confirmation", {
      name: "email/send",
      data: {
        to: userEmail,
        toUserId: userId,
        templateName: "order-confirmation",
        templateProps: {
          customerName: userName, orderNumber, items, totalPrice,
          paymentMethod, pickupTime, orderUrl: `${baseUrl}/orders/${orderId}`,
        },
      },
    });

    await step.run("create-notification", async () => {
      const { prisma } = await import("@/lib/prisma");
      await prisma.notification.create({
        data: {
          userId, type: "ORDER", title: "Order Placed!",
          message: `Your order #${orderNumber} has been placed.`,
          link: `/orders/${orderId}`,
        },
      });
    });
  },
);

export const onOrderReady = inngest.createFunction(
  { id: "on-order-ready", name: "Handle Order Ready" },
  { event: "order/ready" },
  async ({ event, step }) => {
    const { orderId, userId, userEmail, userName, orderNumber } = event.data;
    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

    await step.sendEvent("send-order-ready-email", {
      name: "email/send",
      data: {
        to: userEmail, toUserId: userId, templateName: "order-ready",
        templateProps: { customerName: userName, orderNumber, orderUrl: `${baseUrl}/orders/${orderId}` },
      },
    });

    await step.run("create-ready-notification", async () => {
      const { prisma } = await import("@/lib/prisma");
      await prisma.notification.create({
        data: {
          userId, type: "ORDER", title: "Order Ready! 🔥",
          message: `Order #${orderNumber} is ready for pickup!`,
          link: `/orders/${orderId}`,
        },
      });
    });

    await step.run("send-push-notification", async () => {
      try {
        const { sendPushToUser } = await import("@/modules/notifications/web-push");
        await sendPushToUser(userId, {
          title: "Order Ready! 🔥",
          body: `Order #${orderNumber} is ready for pickup!`,
          url: `/orders/${orderId}`,
        });
      } catch {
        // Web push may not be configured yet — ignore
      }
    });
  },
);

export const onOrderCancelled = inngest.createFunction(
  { id: "on-order-cancelled", name: "Handle Order Cancelled" },
  { event: "order/cancelled" },
  async ({ event, step }) => {
    const { orderId, userId, userEmail, userName, orderNumber, reason, refundNote } = event.data;

    await step.sendEvent("send-order-cancelled-email", {
      name: "email/send",
      data: {
        to: userEmail, toUserId: userId, templateName: "order-cancelled",
        templateProps: { customerName: userName, orderNumber, reason, refundNote },
      },
    });

    await step.run("create-cancelled-notification", async () => {
      const { prisma } = await import("@/lib/prisma");
      await prisma.notification.create({
        data: {
          userId, type: "ORDER", title: "Order Cancelled",
          message: `Order #${orderNumber} has been cancelled.`,
          link: `/orders/${orderId}`,
        },
      });
    });
  },
);
