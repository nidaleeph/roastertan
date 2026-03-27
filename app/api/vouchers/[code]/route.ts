import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { getVoucherByCode, isVoucherValid } from "@/modules/loyalty/vouchers";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> },
) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { code } = await params;
  const voucher = await getVoucherByCode(code);

  if (!voucher) return NextResponse.json({ error: "Voucher not found" }, { status: 404 });
  if (!isVoucherValid(voucher)) return NextResponse.json({ error: "Voucher is expired or fully used" }, { status: 400 });

  // Check personal voucher ownership
  if (voucher.userId && voucher.userId !== session.user.id) {
    return NextResponse.json({ error: "This voucher belongs to another user" }, { status: 403 });
  }

  return NextResponse.json({
    id: voucher.id,
    code: voucher.code,
    type: voucher.type,
    discountPercent: voucher.discountPercent,
    discountAmount: voucher.discountAmount ? Number(voucher.discountAmount) : null,
    freeMeal: voucher.freeMeal,
  });
}
