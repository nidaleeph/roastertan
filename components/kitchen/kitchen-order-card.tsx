import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type Props = {
  order: {
    id: string; orderNumber: string; status: string;
    user: { name: string };
    orderItems: Array<{ quantity: number; dish: { name: string } }>;
    createdAt: string;
  };
};

export function KitchenOrderCard({ order }: Props) {
  const minutes = Math.round((Date.now() - new Date(order.createdAt).getTime()) / 60000);

  return (
    <Card className={`p-4 ${order.status === "READY" ? "border-accent border-2" : ""}`}>
      <div className="flex justify-between items-start mb-2">
        <span className="font-mono font-bold text-lg text-primary">{order.orderNumber}</span>
        <Badge variant={order.status === "READY" ? "success" : "warning"}>{order.status}</Badge>
      </div>
      <p className="text-sm font-semibold mb-2">{order.user.name}</p>
      <ul className="space-y-1">
        {order.orderItems.map((item, i) => (
          <li key={i} className="text-lg font-heading font-bold">
            {item.quantity}× {item.dish.name}
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted mt-3">{minutes}m ago</p>
    </Card>
  );
}
