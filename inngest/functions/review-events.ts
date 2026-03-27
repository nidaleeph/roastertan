import { inngest } from "../client";

export const onOrderCompletedReviewRequest = inngest.createFunction(
  { id: "on-order-completed-review-request", name: "Send Review Request After Order Completed" },
  { event: "order/completed" },
  async ({ event, step }) => {
    const { orderId, userId, userEmail, userName, dishNames } = event.data;
    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

    await step.sleep("wait-before-review-request", "2h");

    const dishName = dishNames?.[0] ?? "your meal";
    await step.sendEvent("send-review-request-email", {
      name: "email/send",
      data: {
        to: userEmail, toUserId: userId, templateName: "review-request",
        templateProps: { customerName: userName, dishName, reviewUrl: `${baseUrl}/orders/${orderId}` },
      },
    });
  },
);
