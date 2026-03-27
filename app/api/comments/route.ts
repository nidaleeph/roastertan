import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { createComment, getApprovedComments, validateCommentInput } from "@/modules/social/comments";

export async function GET(request: NextRequest) {
  const dishId = request.nextUrl.searchParams.get("dishId");
  if (!dishId) return NextResponse.json({ error: "dishId required" }, { status: 400 });
  return NextResponse.json(await getApprovedComments(dishId));
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { dishId, text } = await request.json();
  const validation = validateCommentInput(text ?? "");
  if (!validation.valid) return NextResponse.json({ error: validation.error }, { status: 400 });
  const comment = await createComment({ userId: session.user.id, dishId, text });
  return NextResponse.json(comment, { status: 201 });
}
