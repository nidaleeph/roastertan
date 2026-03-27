import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { getPusher } from "@/modules/notifications/pusher";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.formData();
  const socketId = body.get("socket_id") as string;
  const channel = body.get("channel_name") as string;

  const pusher = getPusher();
  const auth = pusher.authorizeChannel(socketId, channel);

  return NextResponse.json(auth);
}
