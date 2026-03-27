import { NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { getActivityLog } from "@/modules/admin/activity-log";

export async function GET() {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const data = await getActivityLog();
  return NextResponse.json(data);
}
