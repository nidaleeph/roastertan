import type { Metadata } from "next";
import Link from "next/link";
import { getAllDishes } from "@/modules/menu/dishes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin — Menu" };

export default async function AdminMenuPage() {
  const dishes = await getAllDishes();

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-heading font-bold text-3xl">Menu</h1>
        <Link href="/admin/menu/new">
          <Button size="sm">+ Add Dish</Button>
        </Link>
      </div>

      {dishes.length === 0 ? (
        <div className="text-center py-16 text-muted">
          <p className="text-lg mb-4">No dishes yet.</p>
          <Link href="/admin/menu/new">
            <Button variant="outline">Add your first dish</Button>
          </Link>
        </div>
      ) : (
        <div className="rounded-2xl border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-hover">
                <th className="text-left px-4 py-3 font-semibold text-muted">Name</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Price</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Tags</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Status</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Actions</th>
              </tr>
            </thead>
            <tbody>
              {dishes.map((dish) => (
                <tr key={dish.id} className="border-b border-border last:border-0 hover:bg-surface-hover/50 transition-colors">
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-semibold">{dish.name}</p>
                      <p className="text-xs text-muted truncate max-w-xs">{dish.description}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-bold text-primary">
                    {formatCurrency(Number(dish.price))}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {dish.tags.slice(0, 3).map((tag) => (
                        <Badge key={tag} variant="info" className="text-xs">
                          {tag.replace("_", " ")}
                        </Badge>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={dish.available ? "success" : "danger"}>
                      {dish.available ? "Available" : "Hidden"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/admin/menu/${dish.id}/edit`}>
                      <Button size="sm" variant="outline">Edit</Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
