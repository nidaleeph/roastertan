import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { getPendingComments, moderateComment } from "@/modules/social/comments";

export async function GET() {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return NextResponse.json(await getPendingComments());
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { commentId, action } = await request.json();
  if (!["APPROVED", "REJECTED"].includes(action)) return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  return NextResponse.json(await moderateComment(commentId, action));
}
