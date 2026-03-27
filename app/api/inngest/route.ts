import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import { sendEmailFunction } from "@/inngest/functions/send-email";
import { onOrderCreated, onOrderReady, onOrderCancelled } from "@/inngest/functions/order-events";
import { onOrderCompletedReviewRequest } from "@/inngest/functions/review-events";
import { onOrderCompletedLoyalty, onUserRegisteredLoyalty } from "@/inngest/functions/loyalty-events";
import { weeklyLoyaltyReset } from "@/inngest/functions/loyalty-cron";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [sendEmailFunction, onOrderCreated, onOrderReady, onOrderCancelled, onOrderCompletedReviewRequest, onOrderCompletedLoyalty, onUserRegisteredLoyalty, weeklyLoyaltyReset],
});
