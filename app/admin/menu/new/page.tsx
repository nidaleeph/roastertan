import type { Metadata } from "next";
import { DishForm } from "@/components/admin/dish-form";

export const metadata: Metadata = { title: "Admin — New Dish" };

export default function NewDishPage() {
  return (
    <div className="p-8">
      <h1 className="font-heading font-bold text-3xl mb-8">New Dish</h1>
      <DishForm />
    </div>
  );
}
