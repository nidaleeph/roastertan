import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { getOrCreateConversation, getAllConversations } from "@/modules/chat/conversations";

export async function GET() {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (isAdmin(session)) {
    const conversations = await getAllConversations();
    return NextResponse.json(conversations);
  }
  const conversation = await getOrCreateConversation(session.user.id);
  return NextResponse.json(conversation);
}
