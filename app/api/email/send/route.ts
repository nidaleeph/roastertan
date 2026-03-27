import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { inngest } = await import("@/inngest/client");
  const data = await request.json();
  const { to, toUserId, templateName, templateProps } = data;

  if (!to || !templateName) {
    return NextResponse.json({ error: "to and templateName are required" }, { status: 400 });
  }

  await inngest.send({
    name: "email/send",
    data: { to, toUserId, templateName, templateProps: templateProps ?? {} },
  });

  return NextResponse.json({ queued: true });
}
