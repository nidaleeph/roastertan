import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { getAllVouchers, createVoucher, deactivateVoucher } from "@/modules/loyalty/vouchers";

export async function GET() {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return NextResponse.json(await getAllVouchers());
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const data = await request.json();
  const voucher = await createVoucher({
    type: data.type ?? "CUSTOM",
    discountPercent: data.discountPercent,
    discountAmount: data.discountAmount,
    freeMeal: data.freeMeal,
    maxUses: data.maxUses,
    userId: data.userId,
    expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
  });
  return NextResponse.json(voucher, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await request.json();
  await deactivateVoucher(id);
  return NextResponse.json({ deactivated: true });
}
