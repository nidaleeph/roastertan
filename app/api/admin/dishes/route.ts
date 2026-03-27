import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/modules/auth/helpers";
import { createDish } from "@/modules/menu/dishes";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const { name, description, imageUrl, price, costPrice, ingredients, tags, orderLimit } = body;

  if (!name || !description || !imageUrl || price == null || costPrice == null) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  try {
    const dish = await createDish({
      name,
      description,
      imageUrl,
      price: parseFloat(price),
      costPrice: parseFloat(costPrice),
      ingredients: ingredients ?? "",
      tags: tags ?? [],
      orderLimit: orderLimit ?? undefined,
    });
    return NextResponse.json(dish, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message ?? "Failed to create dish" }, { status: 500 });
  }
}
