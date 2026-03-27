import { notFound } from "next/navigation";
import Image from "next/image";
import { TagBadge } from "@/components/menu/tag-badge";
import { ReviewList } from "@/components/social/review-list";
import { CommentList } from "@/components/social/comment-list";
import { ShareButtons } from "@/components/social/share-buttons";
import { formatCurrency } from "@/lib/utils";

export default async function DishDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { prisma } = await import("@/lib/prisma");
  const dish = await prisma.dish.findUnique({ where: { id } });
  if (!dish) notFound();

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
        <div className="relative h-80 rounded-2xl overflow-hidden">
          <Image src={dish.imageUrl} alt={dish.name} fill className="object-cover" sizes="50vw" />
        </div>
        <div>
          <h1 className="font-heading font-bold text-3xl mb-2">{dish.name}</h1>
          <span className="text-2xl font-heading font-bold text-primary">{formatCurrency(Number(dish.price))}</span>
          <p className="text-muted mt-4 leading-relaxed">{dish.description}</p>
          <div className="flex flex-wrap gap-1.5 mt-4">{dish.tags.map((tag) => <TagBadge key={tag} tag={tag} />)}</div>
          <p className="text-sm text-muted mt-4"><strong>Ingredients:</strong> {dish.ingredients}</p>
          <div className="mt-6"><ShareButtons title={`${dish.name} at Roaster Tan`} url={`/menu/${dish.id}`} /></div>
        </div>
      </div>
      <section className="mb-12"><h2 className="font-heading font-bold text-2xl mb-4">Reviews</h2><ReviewList dishId={dish.id} /></section>
      <section><h2 className="font-heading font-bold text-2xl mb-4">Comments</h2><CommentList dishId={dish.id} /></section>
    </div>
  );
}
