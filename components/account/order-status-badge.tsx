import type { LucideIcon } from "lucide-react";
import { CheckCircle2, Clock, PackageCheck, RotateCcw, Truck, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types";

export const ORDER_STATUS: Record<
  OrderStatus,
  { label: string; icon: LucideIcon; className: string; dot: string }
> = {
  pending: {
    label: "در انتظار پرداخت",
    icon: Clock,
    className: "bg-warning-light text-warning ring-warning/20",
    dot: "bg-warning",
  },
  processing: {
    label: "در حال آماده‌سازی",
    icon: PackageCheck,
    className: "bg-info-light text-info ring-info/20",
    dot: "bg-info",
  },
  shipped: {
    label: "ارسال شده",
    icon: Truck,
    className: "bg-gold-light/60 text-gold-dark ring-gold-dark/20",
    dot: "bg-gold-dark",
  },
  delivered: {
    label: "تحویل داده شده",
    icon: CheckCircle2,
    className: "bg-success-light text-success ring-success/20",
    dot: "bg-success",
  },
  cancelled: {
    label: "لغو شده",
    icon: XCircle,
    className: "bg-destructive-light text-destructive ring-destructive/20",
    dot: "bg-destructive",
  },
  returned: {
    label: "مرجوع شده",
    icon: RotateCcw,
    className: "bg-warning-light text-warning ring-warning/20",
    dot: "bg-warning",
  },
};

/**
 * Order status badge — semantic colours, distinct from the brand palette
 * (PRD §25, §30). Active states get a softly pulsing dot.
 */
export function OrderStatusBadge({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  const config = ORDER_STATUS[status] ?? ORDER_STATUS.processing;
  const live = status === "pending" || status === "processing" || status === "shipped";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ring-1",
        config.className,
        className,
      )}
    >
      <span className="relative flex size-1.5">
        {live ? (
          <span className={cn("absolute inset-0 animate-ping rounded-full opacity-70", config.dot)} />
        ) : null}
        <span className={cn("relative size-1.5 rounded-full", config.dot)} />
      </span>
      {config.label}
    </span>
  );
}
