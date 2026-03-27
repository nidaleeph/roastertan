import { cn } from "@/lib/utils";

type Variant = "default" | "primary" | "success" | "warning" | "danger" | "info";

const variantStyles: Record<Variant, string> = {
  default: "bg-muted/20 text-muted",
  primary: "bg-primary/15 text-primary",
  success: "bg-accent/15 text-accent",
  warning: "bg-secondary/30 text-dark-base dark:text-secondary",
  danger: "bg-error/15 text-error",
  info: "bg-info/15 text-info",
};

type BadgeProps = {
  children: React.ReactNode;
  variant?: Variant;
  className?: string;
};

export function Badge({ children, variant = "default", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        variantStyles[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
