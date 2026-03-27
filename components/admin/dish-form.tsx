"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const DIETARY_TAGS = ["VEGAN", "VEGETARIAN", "GLUTEN_FREE", "SPICY", "HALAL", "DAIRY_FREE"];

type DishFormProps = {
  initialData?: {
    id: string;
    name: string;
    description: string;
    imageUrl: string;
    price: number;
    costPrice: number;
    ingredients: string;
    tags: string[];
    orderLimit?: number | null;
    available: boolean;
  };
};

export function DishForm({ initialData }: DishFormProps) {
  const router = useRouter();
  const isEdit = !!initialData?.id;

  const [name, setName] = useState(initialData?.name ?? "");
  const [description, setDescription] = useState(initialData?.description ?? "");
  const [imageUrl, setImageUrl] = useState(initialData?.imageUrl ?? "");
  const [price, setPrice] = useState(String(initialData?.price ?? ""));
  const [costPrice, setCostPrice] = useState(String(initialData?.costPrice ?? ""));
  const [ingredients, setIngredients] = useState(initialData?.ingredients ?? "");
  const [tags, setTags] = useState<string[]>(initialData?.tags ?? []);
  const [orderLimit, setOrderLimit] = useState(String(initialData?.orderLimit ?? ""));
  const [available, setAvailable] = useState(initialData?.available ?? true);
  const [saving, setSaving] = useState(false);

  function toggleTag(tag: string) {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    try {
      const body = {
        name,
        description,
        imageUrl,
        price: parseFloat(price),
        costPrice: parseFloat(costPrice),
        ingredients,
        tags,
        orderLimit: orderLimit ? parseInt(orderLimit) : undefined,
        available,
      };

      const url = isEdit ? `/api/admin/dishes/${initialData.id}` : "/api/admin/dishes";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to save dish");
      }

      toast.success(isEdit ? "Dish updated!" : "Dish created!");
      router.push("/admin/menu");
      router.refresh();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 max-w-xl">
      <Input
        label="Dish Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
        placeholder="e.g. Chicken Adobo Bowl"
      />
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-foreground">Description</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          required
          className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-foreground placeholder:text-muted outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
          placeholder="Describe the dish..."
        />
      </div>
      <Input
        label="Image URL"
        value={imageUrl}
        onChange={(e) => setImageUrl(e.target.value)}
        required
        placeholder="https://..."
        type="url"
      />
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Price (PHP)"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          required
          type="number"
          min="0"
          step="0.01"
          placeholder="120"
        />
        <Input
          label="Cost Price (PHP)"
          value={costPrice}
          onChange={(e) => setCostPrice(e.target.value)}
          required
          type="number"
          min="0"
          step="0.01"
          placeholder="60"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-foreground">Ingredients</label>
        <textarea
          value={ingredients}
          onChange={(e) => setIngredients(e.target.value)}
          rows={2}
          className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-foreground placeholder:text-muted outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
          placeholder="Chicken, soy sauce, vinegar, garlic..."
        />
      </div>

      {/* Dietary Tags */}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-foreground">Dietary Tags</label>
        <div className="flex flex-wrap gap-2">
          {DIETARY_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => toggleTag(tag)}
              className={cn(
                "px-3 py-1 rounded-full text-xs font-semibold border-2 transition-all",
                tags.includes(tag)
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border text-muted hover:border-primary/40",
              )}
            >
              {tag.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      <Input
        label="Order Limit (optional)"
        value={orderLimit}
        onChange={(e) => setOrderLimit(e.target.value)}
        type="number"
        min="1"
        placeholder="Leave blank for unlimited"
      />

      <label className="flex items-center gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={available}
          onChange={(e) => setAvailable(e.target.checked)}
          className="w-4 h-4 accent-primary"
        />
        <span className="text-sm font-medium text-foreground">Available for ordering</span>
      </label>

      <div className="flex gap-3 pt-2">
        <Button type="submit" loading={saving}>
          {saving ? "Saving..." : isEdit ? "Update Dish" : "Create Dish"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
