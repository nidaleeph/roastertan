import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";

type VoucherCardProps = {
  voucher: {
    id: string; code: string; type: string; discountPercent: number | null;
    discountAmount: number | null; freeMeal: boolean; expiresAt: string | null; active: boolean;
  };
};

const TYPE_LABELS: Record<string, string> = {
  FIRST_ORDER: "First Order", FIFTH_ORDER: "Milestone", STREAK: "Streak Reward",
  REFERRAL: "Referral", CUSTOM: "Special",
};

export function VoucherCard({ voucher }: VoucherCardProps) {
  const discount = voucher.freeMeal
    ? "FREE MEAL"
    : voucher.discountPercent
      ? `${voucher.discountPercent}% OFF`
      : voucher.discountAmount
        ? `${formatCurrency(voucher.discountAmount)} OFF`
        : "Discount";

  return (
    <Card className="p-4 border-l-4 border-l-primary">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-heading font-bold text-xl text-primary">{discount}</p>
          <Badge variant="info" className="mt-1">{TYPE_LABELS[voucher.type] ?? voucher.type}</Badge>
        </div>
        <code className="font-mono font-bold text-sm bg-surface-hover px-3 py-1 rounded-lg">{voucher.code}</code>
      </div>
      {voucher.expiresAt && (
        <p className="text-xs text-muted mt-2">
          Expires: {new Date(voucher.expiresAt).toLocaleDateString("en-PH")}
        </p>
      )}
    </Card>
  );
}
