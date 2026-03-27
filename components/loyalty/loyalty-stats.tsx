import { Card } from "@/components/ui/card";

type Props = {
  stats: { totalOrders: number; weeklyOrders: number; consecutiveDays: number; freeMealsClaimed: number };
};

export function LoyaltyStats({ stats }: Props) {
  const items = [
    { label: "Total Orders", value: stats.totalOrders, icon: "📦" },
    { label: "This Week", value: stats.weeklyOrders, icon: "📅" },
    { label: "Day Streak", value: stats.consecutiveDays, icon: "🔥" },
    { label: "Free Meals", value: stats.freeMealsClaimed, icon: "🎉" },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {items.map((item) => (
        <Card key={item.label} className="p-4 text-center">
          <div className="text-2xl mb-1">{item.icon}</div>
          <p className="text-xs text-muted">{item.label}</p>
          <p className="font-heading font-bold text-2xl">{item.value}</p>
        </Card>
      ))}
    </div>
  );
}
