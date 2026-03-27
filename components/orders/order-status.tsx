import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type OrderStatus = "PENDING" | "PREPARING" | "READY" | "COMPLETED" | "CANCELLED";

type OrderStatusBadgeProps = {
  status: string;
};

const statusConfig: Record<string, { label: string; variant: "warning" | "primary" | "success" | "default" | "danger" }> = {
  PENDING: { label: "Pending", variant: "warning" },
  PREPARING: { label: "Preparing", variant: "primary" },
  READY: { label: "Ready", variant: "success" },
  COMPLETED: { label: "Completed", variant: "default" },
  CANCELLED: { label: "Cancelled", variant: "danger" },
};

export function OrderStatusBadge({ status }: OrderStatusBadgeProps) {
  const config = statusConfig[status] ?? { label: status, variant: "default" as const };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}

const TRACKER_STEPS: { key: OrderStatus; label: string }[] = [
  { key: "PENDING", label: "Pending" },
  { key: "PREPARING", label: "Preparing" },
  { key: "READY", label: "Ready" },
  { key: "COMPLETED", label: "Completed" },
];

const STATUS_INDEX: Record<string, number> = {
  PENDING: 0,
  PREPARING: 1,
  READY: 2,
  COMPLETED: 3,
  CANCELLED: -1,
};

type OrderStatusTrackerProps = {
  status: string;
};

export function OrderStatusTracker({ status }: OrderStatusTrackerProps) {
  const currentIndex = STATUS_INDEX[status] ?? -1;
  const isCancelled = status === "CANCELLED";

  if (isCancelled) {
    return (
      <div className="flex items-center justify-center py-4">
        <Badge variant="danger" className="text-sm px-4 py-1.5">Order Cancelled</Badge>
      </div>
    );
  }

  return (
    <div className="flex items-center w-full">
      {TRACKER_STEPS.map((step, idx) => {
        const isActive = idx === currentIndex;
        const isCompleted = idx < currentIndex;

        return (
          <div key={step.key} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1">
              <div
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors",
                  isCompleted
                    ? "bg-primary text-white"
                    : isActive
                    ? "bg-primary/20 border-2 border-primary text-primary"
                    : "bg-border/50 text-muted",
                )}
              >
                {isCompleted ? (
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  idx + 1
                )}
              </div>
              <span
                className={cn(
                  "text-xs font-medium whitespace-nowrap",
                  isActive ? "text-primary" : isCompleted ? "text-foreground" : "text-muted",
                )}
              >
                {step.label}
              </span>
            </div>

            {idx < TRACKER_STEPS.length - 1 && (
              <div
                className={cn(
                  "flex-1 h-0.5 mx-2 mb-5 transition-colors",
                  isCompleted ? "bg-primary" : "bg-border",
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
