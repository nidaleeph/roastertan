import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";

export async function GET() {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { prisma } = await import("@/lib/prisma");
  const rules = await prisma.emailRule.findMany({
    orderBy: { createdAt: "desc" },
    include: { targetUser: { select: { name: true, email: true } } },
  });
  return NextResponse.json(rules);
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { prisma } = await import("@/lib/prisma");
  const data = await request.json();
  const rule = await prisma.emailRule.create({
    data: {
      type: data.type,
      targetEmail: data.targetEmail ?? null,
      targetUserId: data.targetUserId ?? null,
      targetCategory: data.targetCategory ?? null,
      active: data.active ?? true,
    },
  });
  return NextResponse.json(rule, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { prisma } = await import("@/lib/prisma");
  const { searchParams } = request.nextUrl;
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing rule ID" }, { status: 400 });

  await prisma.emailRule.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
