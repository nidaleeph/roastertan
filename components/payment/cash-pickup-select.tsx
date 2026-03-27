import { cn } from "@/lib/utils";

type CashPickupSelectProps = {
  selected: boolean;
  onSelect: () => void;
};

export function CashPickupSelect({ selected, onSelect }: CashPickupSelectProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "w-full flex items-center gap-4 rounded-2xl border-2 p-4 transition-all text-left",
        selected
          ? "border-primary bg-primary/5"
          : "border-border bg-surface hover:border-primary/40",
      )}
    >
      <div
        className={cn(
          "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
          selected ? "border-primary bg-primary" : "border-border",
        )}
      >
        {selected && (
          <svg
            className="h-3 w-3 text-white"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={3}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </div>
      <div>
        <p className="font-semibold text-foreground">Cash on Pickup</p>
        <p className="text-sm text-muted">Pay when you collect your order</p>
      </div>
    </button>
  );
}
