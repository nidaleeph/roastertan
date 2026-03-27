import { render } from "@react-email/components";
import nodemailer from "nodemailer";
import { checkEmailRules, getActiveRules } from "./rules";
import { getTemplate, getSubject } from "./templates";

const transporter = nodemailer.createTransport({
  host: "smtp.sendgrid.net",
  port: 587,
  auth: {
    user: "apikey",
    pass: process.env.SENDGRID_API_KEY!,
  },
});

type SendEmailParams = {
  to: string;
  toUserId?: string | null;
  templateName: string;
  templateProps: Record<string, any>;
};

type SendResult =
  | { status: "SENT"; emailLogId: string }
  | { status: "HELD"; emailLogId: string; ruleId: string }
  | { status: "BLOCKED"; emailLogId: string; ruleId: string }
  | { status: "FAILED"; emailLogId: string; error: string };

export async function sendEmail(params: SendEmailParams): Promise<SendResult> {
  const { prisma } = await import("@/lib/prisma");
  const template = getTemplate(params.templateName);
  if (!template) throw new Error(`Unknown email template: ${params.templateName}`);

  const subject = getSubject(params.templateName, params.templateProps);

  const log = await prisma.emailLog.create({
    data: {
      toEmail: params.to,
      toUserId: params.toUserId,
      templateName: params.templateName,
      subject,
      status: "QUEUED",
      category: template.category,
    },
  });

  const rules = await getActiveRules();
  const ruleResult = checkEmailRules(rules, {
    toEmail: params.to,
    toUserId: params.toUserId ?? null,
    category: template.category,
  });

  if (ruleResult.action === "BLOCKED") {
    await prisma.emailLog.update({ where: { id: log.id }, data: { status: "BLOCKED" } });
    return { status: "BLOCKED", emailLogId: log.id, ruleId: ruleResult.ruleId };
  }

  if (ruleResult.action === "HELD") {
    await prisma.emailLog.update({ where: { id: log.id }, data: { status: "HELD" } });
    return { status: "HELD", emailLogId: log.id, ruleId: ruleResult.ruleId };
  }

  try {
    const { default: EmailComponent } = await import(`@/emails/${params.templateName}`);
    const html = await render(EmailComponent(params.templateProps));

    await transporter.sendMail({
      from: `"Roaster Tan" <${process.env.EMAIL_FROM ?? "noreply@roastertan.com"}>`,
      to: params.to,
      subject,
      html,
    });

    await prisma.emailLog.update({ where: { id: log.id }, data: { status: "SENT", sentAt: new Date() } });
    return { status: "SENT", emailLogId: log.id };
  } catch (error: any) {
    await prisma.emailLog.update({ where: { id: log.id }, data: { status: "FAILED", error: error.message ?? "Unknown error" } });
    return { status: "FAILED", emailLogId: log.id, error: error.message };
  }
}

export async function releaseHeldEmail(emailLogId: string): Promise<SendResult> {
  const { prisma } = await import("@/lib/prisma");
  const log = await prisma.emailLog.findUnique({ where: { id: emailLogId } });
  if (!log || log.status !== "HELD") throw new Error("Email not found or not in HELD status");

  try {
    const { default: EmailComponent } = await import(`@/emails/${log.templateName}`);
    const html = await render(EmailComponent({}));

    await transporter.sendMail({
      from: `"Roaster Tan" <${process.env.EMAIL_FROM ?? "noreply@roastertan.com"}>`,
      to: log.toEmail,
      subject: log.subject,
      html,
    });

    await prisma.emailLog.update({ where: { id: emailLogId }, data: { status: "SENT", sentAt: new Date() } });
    return { status: "SENT", emailLogId };
  } catch (error: any) {
    await prisma.emailLog.update({ where: { id: emailLogId }, data: { status: "FAILED", error: error.message } });
    return { status: "FAILED", emailLogId, error: error.message };
  }
}
