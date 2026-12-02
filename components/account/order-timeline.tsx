import type { LucideIcon } from "lucide-react";
import { Check, CreditCard, PackageCheck, RotateCcw, Truck, Home, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types";

const STEPS: { label: string; icon: LucideIcon }[] = [
  { label: "ثبت و پرداخت", icon: CreditCard },
  { label: "آماده‌سازی", icon: PackageCheck },
  { label: "ارسال", icon: Truck },
  { label: "تحویل", icon: Home },
];

/** Index of the step the order is currently on (-1 = cancelled/returned). */
export function orderStepIndex(status: OrderStatus): number {
  switch (status) {
    case "pending":
      return 0;
    case "processing":
      return 1;
    case "shipped":
      return 2;
    case "delivered":
      return 4; // every step done
    default:
      return -1;
  }
}

/** Compact 4-segment progress bar for order cards. */
export function OrderProgressBar({ status }: { status: OrderStatus }) {
  const current = orderStepIndex(status);
  if (current < 0) return null;
  return (
    <div className="flex gap-1" aria-hidden>
      {STEPS.map((step, i) => (
        <span
          key={step.label}
          className={cn(
            "h-1.5 flex-1 rounded-full",
            i < current
              ? "bg-success"
              : i === current
                ? "bg-gradient-to-l from-gold to-gold-dark"
                : "bg-border/70",
          )}
        />
      ))}
    </div>
  );
}

/**
 * Order stepper (PRD §31): horizontal on tablet/desktop, vertical on
 * phones. Completed, current and upcoming steps are clearly distinct.
 */
export function OrderTimeline({ status }: { status: OrderStatus }) {
  const current = orderStepIndex(status);

  if (current < 0) {
    const cancelled = status === "cancelled";
    const Icon = cancelled ? XCircle : RotateCcw;
    return (
      <div className="flex items-center gap-4 rounded-2xl bg-destructive-light px-5 py-4 ring-1 ring-destructive/15">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-destructive text-white">
          <Icon className="size-5" aria-hidden />
        </span>
        <div>
          <p className="text-sm font-extrabold text-destructive">
            {cancelled ? "این سفارش لغو شده است" : "این سفارش مرجوع شده است"}
          </p>
          <p className="mt-0.5 text-xs leading-6 text-text-secondary">
            {cancelled
              ? "برای اطلاعات بیشتر می‌توانید با پشتیبانی فروشگاه تماس بگیرید."
              : "مراحل مرجوعی این سفارش ثبت شده است."}
          </p>
        </div>
      </div>
    );
  }

  const progress = Math.min(current, STEPS.length - 1) / (STEPS.length - 1);

  return (
    <ol className="relative grid gap-0 sm:grid-cols-4 sm:gap-2">
      {/* Horizontal rail (sm+) */}
      <div aria-hidden className="absolute top-5 right-[12.5%] left-[12.5%] hidden h-1 rounded-full bg-border/70 sm:block">
        <div
          className="h-full origin-right rounded-full bg-gradient-to-l from-success via-success to-gold transition-transform duration-1000 ease-out-expo"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>

      {STEPS.map((step, i) => {
        const done = i < current;
        const active = i === current;
        const Icon = done ? Check : step.icon;
        const state = done ? "تکمیل شده" : active ? (i === 0 ? "در انتظار پرداخت" : "در جریان") : "در انتظار";
        return (
          <li
            key={step.label}
            aria-current={active ? "step" : undefined}
            className="relative flex gap-4 pb-6 last:pb-0 sm:flex-col sm:items-center sm:gap-3 sm:pb-0 sm:text-center"
          >
            {/* Vertical connector (mobile) */}
            {i < STEPS.length - 1 ? (
              <span
                aria-hidden
                className={cn(
                  "absolute top-11 right-[1.2rem] bottom-1 w-0.5 rounded-full sm:hidden",
                  done ? "bg-success" : "bg-border",
                )}
              />
            ) : null}
            <span
              className={cn(
                "relative z-10 grid size-10 shrink-0 place-items-center rounded-full ring-4 ring-surface transition-all duration-500",
                done && "bg-success text-white",
                active && "bg-gradient-to-br from-gold to-gold-dark text-primary shadow-gold",
                !done && !active && "bg-surface-secondary text-text-muted",
              )}
            >
              {active ? (
                <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-gold/40" />
              ) : null}
              <Icon className="relative size-[18px]" aria-hidden />
            </span>
            <div className="pt-1.5 sm:pt-0">
              <p className={cn("text-sm font-bold", done || active ? "text-text" : "text-text-muted")}>
                {step.label}
              </p>
              <p
                className={cn(
                  "mt-0.5 text-[11px] font-semibold",
                  done ? "text-success" : active ? "text-gold-dark" : "text-text-muted",
                )}
              >
                {state}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
