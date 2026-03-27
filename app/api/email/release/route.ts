import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { releaseHeldEmail } from "@/modules/email/send";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { emailLogIds } = await request.json();
  if (!Array.isArray(emailLogIds) || emailLogIds.length === 0) {
    return NextResponse.json({ error: "emailLogIds must be a non-empty array" }, { status: 400 });
  }

  const results = await Promise.allSettled(
    emailLogIds.map((id: string) => releaseHeldEmail(id)),
  );

  const summary = results.map((r, i) => ({
    id: emailLogIds[i],
    status: r.status === "fulfilled" ? r.value.status : "FAILED",
    error: r.status === "rejected" ? r.reason?.message : undefined,
  }));

  return NextResponse.json({ results: summary });
}
