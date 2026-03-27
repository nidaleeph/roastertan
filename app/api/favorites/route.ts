import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { toggleFavorite, getUserFavorites } from "@/modules/social/favorites";

export async function GET() {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await getUserFavorites(session.user.id));
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { dishId } = await request.json();
  if (!dishId) return NextResponse.json({ error: "dishId required" }, { status: 400 });
  return NextResponse.json(await toggleFavorite(session.user.id, dishId));
}
