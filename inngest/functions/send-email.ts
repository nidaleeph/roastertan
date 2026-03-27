import { inngest } from "../client";
import { sendEmail } from "@/modules/email/send";

export const sendEmailFunction = inngest.createFunction(
  { id: "send-email", name: "Send Email", retries: 3 },
  { event: "email/send" },
  async ({ event }) => {
    const { to, toUserId, templateName, templateProps } = event.data;
    return await sendEmail({ to, toUserId, templateName, templateProps });
  },
);
