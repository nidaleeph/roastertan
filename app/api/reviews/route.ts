import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { createReview, getReviewsForDish, getDishRatingStats, validateReviewInput } from "@/modules/social/reviews";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const dishId = searchParams.get("dishId");
  if (!dishId) return NextResponse.json({ error: "dishId required" }, { status: 400 });
  const [reviews, stats] = await Promise.all([getReviewsForDish(dishId), getDishRatingStats(dishId)]);
  return NextResponse.json({ reviews, ...stats });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json();
  const validation = validateReviewInput({ rating: body.rating, text: body.text });
  if (!validation.valid) return NextResponse.json({ error: validation.error }, { status: 400 });
  try {
    const review = await createReview({ userId: session.user.id, dishId: body.dishId, orderId: body.orderId, rating: body.rating, text: body.text, photoUrl: body.photoUrl });
    return NextResponse.json(review, { status: 201 });
  } catch (error: any) { return NextResponse.json({ error: error.message }, { status: 400 }); }
}
