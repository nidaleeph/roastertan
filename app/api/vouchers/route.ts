import { NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { getUserVouchers } from "@/modules/loyalty/vouchers";

export async function GET() {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const vouchers = await getUserVouchers(session.user.id);
  return NextResponse.json(vouchers);
}
