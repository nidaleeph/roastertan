import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { prisma } = await import("@/lib/prisma");
  const { searchParams } = request.nextUrl;
  const status = searchParams.get("status");
  const category = searchParams.get("category");
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = 50;

  const where: any = {};
  if (status) where.status = status;
  if (category) where.category = category;

  const [logs, total] = await Promise.all([
    prisma.emailLog.findMany({
      where, orderBy: { createdAt: "desc" }, take: limit, skip: (page - 1) * limit,
      include: { toUser: { select: { name: true, email: true } } },
    }),
    prisma.emailLog.count({ where }),
  ]);

  return NextResponse.json({ logs, total, page, pages: Math.ceil(total / limit) });
}
