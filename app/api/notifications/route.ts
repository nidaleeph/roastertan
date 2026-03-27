import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { getNotifications, getUnreadCount, markAllRead, markRead } from "@/modules/notifications/in-app";

export async function GET() {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [notifications, unreadCount] = await Promise.all([
    getNotifications(session.user.id), getUnreadCount(session.user.id),
  ]);
  return NextResponse.json({ notifications, unreadCount });
}

export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { action, notificationId } = await request.json();
  if (action === "markAllRead") await markAllRead(session.user.id);
  else if (action === "markRead" && notificationId) await markRead(notificationId);
  return NextResponse.json({ success: true });
}
