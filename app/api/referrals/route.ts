import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { validateAndGetReferrer, trackReferral, getReferralStats, isValidReferralCode } from "@/modules/referral/referrals";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    if (!isValidReferralCode(code)) return NextResponse.json({ error: "Invalid code" }, { status: 400 });
    const referrer = await validateAndGetReferrer(code);
    if (!referrer) return NextResponse.json({ error: "Code not found" }, { status: 404 });
    return NextResponse.json({ referrer: { name: referrer.name } });
  }
  return NextResponse.json(await getReferralStats(session.user.id));
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { referralCode } = await request.json();
  const referrer = await validateAndGetReferrer(referralCode);
  if (!referrer) return NextResponse.json({ error: "Invalid referral code" }, { status: 404 });
  try {
    return NextResponse.json(await trackReferral(referrer.id, session.user.id), { status: 201 });
  } catch (error: any) { return NextResponse.json({ error: error.message }, { status: 400 }); }
}
