"use client";

import {
  CheckCircle2,
  Clock,
  Package,
  RotateCcw,
  Truck,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ORDER_STATUS_LABELS, isOrderStatus, type OrderStatusValue } from "@/lib/order-status";

export interface OrderStatusMeta {
  label: string;
  icon: LucideIcon;
  /** Classes for a soft pill (background + text + border). */
  pill: string;
  /** Solid color used for dots, icons and stepper accents. */
  color: string;
  /** Soft background color for icon tiles. */
  soft: string;
  hint: string;
}

export const ORDER_STATUS_META: Record<OrderStatusValue, OrderStatusMeta> = {
  pending: {
    label: ORDER_STATUS_LABELS.pending,
    icon: Clock,
    pill: "border-warning/25 bg-warning-light text-warning",
    color: "var(--warning)",
    soft: "var(--warning-light)",
    hint: "منتظر بررسی و تأیید",
  },
  processing: {
    label: ORDER_STATUS_LABELS.processing,
    icon: Package,
    pill: "border-info/25 bg-info-light text-info",
    color: "var(--info)",
    soft: "var(--info-light)",
    hint: "در حال آماده‌سازی و بسته‌بندی",
  },
  shipped: {
    label: ORDER_STATUS_LABELS.shipped,
    icon: Truck,
    pill: "border-gold-dark/30 bg-gold-light/60 text-primary",
    color: "var(--gold-dark)",
    soft: "color-mix(in srgb, var(--gold-light) 60%, transparent)",
    hint: "تحویل شرکت حمل‌ونقل شده",
  },
  delivered: {
    label: ORDER_STATUS_LABELS.delivered,
    icon: CheckCircle2,
    pill: "border-success/25 bg-success-light text-success",
    color: "var(--success)",
    soft: "var(--success-light)",
    hint: "به دست مشتری رسیده",
  },
  cancelled: {
    label: ORDER_STATUS_LABELS.cancelled,
    icon: XCircle,
    pill: "border-destructive/25 bg-destructive-light text-destructive",
    color: "var(--destructive)",
    soft: "var(--destructive-light)",
    hint: "سفارش لغو شده است",
  },
  returned: {
    label: ORDER_STATUS_LABELS.returned,
    icon: RotateCcw,
    pill: "border-border bg-surface-secondary text-text-secondary",
    color: "var(--text-secondary)",
    soft: "var(--surface-secondary)",
    hint: "کالا به فروشگاه برگشت خورده",
  },
};

export function getStatusMeta(status: string): OrderStatusMeta {
  return isOrderStatus(status)
    ? ORDER_STATUS_META[status]
    : {
        label: status,
        icon: Clock,
        pill: "border-border bg-surface-secondary text-text-secondary",
        color: "var(--text-muted)",
        soft: "var(--surface-secondary)",
        hint: "",
      };
}

export function StatusPill({
  status,
  size = "sm",
  className,
}: {
  status: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const meta = getStatusMeta(status);
  const Icon = meta.icon;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border font-medium",
        size === "sm" ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs",
        meta.pill,
        className
      )}
    >
      <Icon className={size === "sm" ? "size-3" : "size-3.5"} aria-hidden />
      {meta.label}
    </span>
  );
}

export function PaidPill({ paidAt, className }: { paidAt: string | null; className?: string }) {
  return paidAt ? (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-success-light px-2 py-0.5 text-[10px] font-medium text-success",
        className
      )}
    >
      <span className="size-1.5 rounded-full bg-success" aria-hidden />
      پرداخت شده
    </span>
  ) : (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-surface-secondary px-2 py-0.5 text-[10px] font-medium text-text-muted",
        className
      )}
    >
      <span className="size-1.5 rounded-full bg-text-muted" aria-hidden />
      پرداخت نشده
    </span>
  );
}

const faNumber = new Intl.NumberFormat("fa-IR");

/** Amounts are stored in Toman. */
export function formatToman(value: string | number | null | undefined): string {
  const n = Number(value ?? 0);
  return `${faNumber.format(Number.isFinite(n) ? Math.round(n) : 0)} تومان`;
}

export function formatFaNumber(value: string | number | null | undefined): string {
  const n = Number(value ?? 0);
  return faNumber.format(Number.isFinite(n) ? n : 0);
}

export function formatTime(dateString: string | null | undefined): string {
  if (!dateString) return "";
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" });
}

export async function copyText(text: string, label = "متن") {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} کپی شد`);
  } catch {
    toast.error("کپی انجام نشد");
  }
}

/** First visible letter of a name, used as avatar initial. */
export function initialOf(name: string | null | undefined): string {
  const trimmed = (name ?? "").trim();
  return trimmed ? Array.from(trimmed)[0]!.toUpperCase() : "؟";
}
