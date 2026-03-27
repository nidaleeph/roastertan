import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import { sendEmailFunction } from "@/inngest/functions/send-email";
import { onOrderCreated, onOrderReady, onOrderCancelled } from "@/inngest/functions/order-events";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [sendEmailFunction, onOrderCreated, onOrderReady, onOrderCancelled],
});
