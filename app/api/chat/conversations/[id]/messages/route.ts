import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { getMessages, sendMessage, markConversationRead } from "@/modules/chat/messages";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const messages = await getMessages(id);
  await markConversationRead(id, session.user.role);
  return NextResponse.json(messages);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const { text } = await request.json();
  if (!text || text.trim().length === 0) {
    return NextResponse.json({ error: "Message text is required" }, { status: 400 });
  }
  const message = await sendMessage({
    conversationId: id, senderId: session.user.id,
    text: text.trim(), senderRole: session.user.role,
  });
  return NextResponse.json(message, { status: 201 });
}
