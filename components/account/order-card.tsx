"use client";

import Image from "next/image";
import Link from "next/link";
import type { Route } from "next";
import { ArrowLeft, CalendarDays, CreditCard, Package } from "lucide-react";
import { OrderStatusBadge } from "@/components/account/order-status-badge";
import { OrderProgressBar } from "@/components/account/order-timeline";
import { formatDate, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types";

const MAX_THUMBS = 4;

type OrderCardData = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  total: number;
  createdAt: string;
  items: { id: string; name: string; image: string; quantity?: number }[];
};

/**
 * Order card for the order history (PRD §30): number, date, status,
 * product thumbnails, a 4-step progress bar and the total. The whole
 * card links to the order detail page.
 */
export function OrderCard({ order, className }: { order: OrderCardData; className?: string }) {
  const itemCount = order.items.reduce((sum, i) => sum + (i.quantity ?? 1), 0);
  const thumbs = order.items.slice(0, MAX_THUMBS);
  const extra = order.items.length - thumbs.length;
  const awaitingPayment = order.status === "pending";

  return (
    <article
      data-reveal
      className={cn(
        "group relative rounded-[1.6rem] bg-surface p-4 ring-1 ring-border/60 transition-all duration-500 ease-out-expo hover:-translate-y-0.5 hover:shadow-[0_24px_50px_-30px_rgb(80_41_9/0.45)] hover:ring-gold/50 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-gold-dark sm:p-5",
        className,
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-gold-light/70 to-gold-light/20 text-gold-dark ring-1 ring-gold/25">
            <Package className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <h3 className="text-[15px] font-extrabold text-text">
              <Link
                href={`/account/orders/${order.id}` as Route}
                className="outline-none after:absolute after:inset-0 after:rounded-[1.6rem]"
              >
                سفارش <span dir="ltr">{order.orderNumber}</span>
              </Link>
            </h3>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-text-muted">
              <CalendarDays className="size-3.5" aria-hidden />
              {formatDate(order.createdAt)}
            </p>
          </div>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      {/* Thumbnails */}
      <div className="mt-4 flex items-center gap-2">
        {thumbs.map((item) => (
          <div
            key={item.id}
            className="relative size-14 shrink-0 overflow-hidden rounded-2xl bg-surface-secondary ring-1 ring-border/50 sm:size-16"
            title={item.name}
          >
            {item.image ? (
              <Image src={item.image} alt={item.name} fill sizes="64px" className="object-cover" />
            ) : null}
            {item.quantity && item.quantity > 1 ? (
              <span className="absolute bottom-1 left-1 rounded-md bg-primary/85 px-1 text-[10px] font-bold text-primary-foreground">
                ×{formatNumber(item.quantity)}
              </span>
            ) : null}
          </div>
        ))}
        {extra > 0 ? (
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-surface-secondary text-sm font-extrabold text-text-secondary ring-1 ring-border/50 sm:size-16">
            +{formatNumber(extra)}
          </span>
        ) : null}
        <p className="ms-auto hidden text-xs font-semibold text-text-muted sm:block">
          {formatNumber(itemCount)} کالا
        </p>
      </div>

      <div className="mt-4">
        <OrderProgressBar status={order.status} />
      </div>

      {/* Footer */}
      <div className="mt-4 flex items-end justify-between gap-3 border-t border-dashed border-border/80 pt-4">
        <div>
          <p className="text-[11px] font-semibold text-text-muted">مبلغ کل</p>
          <p className="text-lg font-black text-primary">
            {formatNumber(order.total)}
            <span className="ms-1 text-[11px] font-medium text-text-muted">تومان</span>
          </p>
        </div>
        <span
          aria-hidden
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all duration-300",
            awaitingPayment
              ? "bg-gold text-primary group-hover:bg-gold-dark group-hover:text-white"
              : "bg-surface-secondary text-text group-hover:bg-primary group-hover:text-primary-foreground",
          )}
        >
          {awaitingPayment ? <CreditCard className="size-3.5" /> : null}
          {awaitingPayment ? "تکمیل پرداخت" : "جزئیات سفارش"}
          <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
        </span>
      </div>
    </article>
  );
}
