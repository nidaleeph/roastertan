import { Card } from "@/components/ui/card";

type Props = { stats: { total: number; sent: number; held: number; blocked: number; failed: number } };

export function EmailStats({ stats }: Props) {
  const items = [
    { label: "Total Emails", value: stats.total, icon: "📧" },
    { label: "Sent", value: stats.sent, icon: "✅" },
    { label: "Held", value: stats.held, icon: "⏸️" },
    { label: "Blocked", value: stats.blocked, icon: "🚫" },
    { label: "Failed", value: stats.failed, icon: "❌" },
  ];
  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
      {items.map((item) => (
        <Card key={item.label} className="p-4 text-center">
          <div className="text-2xl mb-1">{item.icon}</div>
          <p className="text-xs text-muted">{item.label}</p>
          <p className="font-heading font-bold text-xl">{item.value}</p>
        </Card>
      ))}
    </div>
  );
}
