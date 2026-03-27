import { inngest } from "../client";

export const weeklyLoyaltyReset = inngest.createFunction(
  { id: "weekly-loyalty-reset", name: "Weekly Loyalty Reset" },
  { cron: "0 0 * * 1" }, // Every Monday at midnight
  async ({ step }) => {
    await step.run("reset-weekly-loyalty", async () => {
      const { resetWeeklyLoyalty } = await import("@/modules/loyalty/engine");
      await resetWeeklyLoyalty();
    });

    return { reset: true, timestamp: new Date().toISOString() };
  },
);
