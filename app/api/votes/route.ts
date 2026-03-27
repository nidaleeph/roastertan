import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { toggleVote, getVoteCount, getUserVotes } from "@/modules/social/voting";

export async function GET(request: NextRequest) {
  const session = await getSession();
  const dishId = request.nextUrl.searchParams.get("dishId");
  if (dishId) { return NextResponse.json({ dishId, count: await getVoteCount(dishId) }); }
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ votes: await getUserVotes(session.user.id) });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { dishId } = await request.json();
  if (!dishId) return NextResponse.json({ error: "dishId required" }, { status: 400 });
  return NextResponse.json(await toggleVote(session.user.id, dishId));
}
