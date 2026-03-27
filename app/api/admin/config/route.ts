import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { getBusinessConfig } from "@/modules/menu/config";

export async function GET() {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const config = await getBusinessConfig();
    return NextResponse.json(config);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const allowed = [
    "businessName",
    "openTime",
    "closeTime",
    "gcashNumber",
    "gcashQrUrl",
    "maintenanceMode",
    "announcementText",
    "announcementActive",
    "openDays",
  ];

  const data: Record<string, unknown> = {};
  for (const key of allowed) {
    if (key in body) {
      data[key] = body[key];
    }
  }

  try {
    const { prisma } = await import("@/lib/prisma");
    const existing = await getBusinessConfig();
    const updated = await prisma.businessConfig.update({
      where: { id: existing.id },
      data,
    });
    return NextResponse.json(updated);
  } catch (error: any) {
    return NextResponse.json({ error: error.message ?? "Failed to update config" }, { status: 500 });
  }
}
