import { NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { getLoyaltyProgress } from "@/modules/loyalty/progress";

export async function GET() {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const progress = await getLoyaltyProgress(session.user.id);
  return NextResponse.json(progress);
}
