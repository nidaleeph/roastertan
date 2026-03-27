import { Badge } from "@/components/ui/badge";

const TAG_CONFIG: Record<string, { label: string; variant: "primary" | "warning" | "danger" | "success" | "info" }> = {
  halal: { label: "Halal", variant: "success" },
  spicy: { label: "🌶 Spicy", variant: "danger" },
  vegetarian: { label: "🥬 Vegetarian", variant: "success" },
  vegan: { label: "🌱 Vegan", variant: "success" },
  "contains-nuts": { label: "🥜 Nuts", variant: "warning" },
  "contains-dairy": { label: "🥛 Dairy", variant: "warning" },
  "gluten-free": { label: "GF", variant: "info" },
};

export function TagBadge({ tag }: { tag: string }) {
  const config = TAG_CONFIG[tag] ?? { label: tag, variant: "default" as const };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
