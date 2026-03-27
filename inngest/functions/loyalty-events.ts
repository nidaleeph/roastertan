import { inngest } from "../client";

export const onOrderCompletedLoyalty = inngest.createFunction(
  { id: "on-order-completed-loyalty", name: "Process Loyalty on Order Completed" },
  { event: "order/completed" },
  async ({ event, step }) => {
    const { userId, userEmail, userName } = event.data;
    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

    const result = await step.run("process-loyalty", async () => {
      const { processOrderCompleted } = await import("@/modules/loyalty/engine");
      return processOrderCompleted(userId);
    });

    // Send reward emails if any
    if (result.rewards.length > 0) {
      for (const reward of result.rewards) {
        await step.sendEvent(`send-loyalty-email-${reward.slice(0, 20)}`, {
          name: "email/send",
          data: {
            to: userEmail,
            toUserId: userId,
            templateName: "loyalty-milestone",
            templateProps: {
              customerName: userName,
              milestone: `${result.loyalty.totalOrders} orders!`,
              reward,
              menuUrl: `${baseUrl}/menu`,
            },
          },
        });
      }
    }

    // Check and complete referral on first order
    if (result.loyalty.totalOrders === 1) {
      await step.run("complete-referral", async () => {
        const { completeReferral } = await import("@/modules/referral/referrals");
        const { processReferralReward } = await import("@/modules/loyalty/engine");

        const referral = await completeReferral(userId);
        if (referral) {
          await processReferralReward(referral.referrerUserId, referral.referredUserId);
        }
      });
    }
  },
);

export const onUserRegisteredLoyalty = inngest.createFunction(
  { id: "on-user-registered-loyalty", name: "Create First Order Voucher on Registration" },
  { event: "user/registered" },
  async ({ event, step }) => {
    const { userId, userEmail, userName } = event.data;
    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

    const voucher = await step.run("create-first-order-voucher", async () => {
      const { processFirstOrderVoucher } = await import("@/modules/loyalty/engine");
      return processFirstOrderVoucher(userId);
    });

    await step.sendEvent("send-welcome-voucher-email", {
      name: "email/send",
      data: {
        to: userEmail,
        toUserId: userId,
        templateName: "promo-notification",
        templateProps: {
          customerName: userName,
          voucherCode: voucher.code,
          description: "here's your 20% discount on your first order!",
          menuUrl: `${baseUrl}/menu`,
        },
      },
    });
  },
);
