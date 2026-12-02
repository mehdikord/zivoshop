"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import type { Route } from "next";
import {
  CalendarDays,
  Check,
  ChevronRight,
  Copy,
  CreditCard,
  Loader2,
  MapPin,
  Phone,
  ReceiptText,
  StickyNote,
  Truck,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { OrderTimeline } from "@/components/account/order-timeline";
import { OrderStatusBadge } from "@/components/account/order-status-badge";
import { useStaggerReveal } from "@/hooks/use-stagger-reveal";
import { formatDate, formatNumber, formatPrice } from "@/lib/format";
import type { Order } from "@/types";

const CARD = "rounded-[1.6rem] bg-surface p-5 ring-1 ring-border/60 sm:p-6";

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          toast.success("کپی شد");
          window.setTimeout(() => setCopied(false), 1800);
        } catch {
          toast.error("کپی انجام نشد");
        }
      }}
      className="grid size-8 shrink-0 place-items-center rounded-xl text-text-muted transition-colors hover:bg-surface-secondary hover:text-primary focus-visible:ring-2 focus-visible:ring-gold-dark focus-visible:outline-none"
    >
      {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
    </button>
  );
}

function CardTitle({ icon: Icon, children }: { icon: typeof MapPin; children: React.ReactNode }) {
  return (
    <h2 className="mb-4 flex items-center gap-2.5 text-sm font-extrabold text-text">
      <span className="grid size-8 place-items-center rounded-xl bg-gold-light/50 text-gold-dark">
        <Icon className="size-4" aria-hidden />
      </span>
      {children}
    </h2>
  );
}

/**
 * Order detail page (PRD §31): status header, stepper, items, payment
 * summary (with pay-now for unpaid orders), address, tracking and note.
 */
export function OrderDetailClient({ order }: { order: Order }) {
  const root = useRef<HTMLDivElement>(null);
  const [paying, setPaying] = useState(false);
  useStaggerReveal(root);

  const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
  const needsPayment = order.status === "pending" && !order.paymentRefId;
  const savings = order.discountTotal;

  const handlePay = async () => {
    if (!order.id || paying) return;
    setPaying(true);
    try {
      const res = await fetch("/api/payment/zarinpal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id }),
      });
      const data = await res.json();
      if (data.success && data.data?.url) {
        window.location.href = data.data.url;
      } else {
        setPaying(false);
        toast.error(data.message || "خطا در اتصال به درگاه پرداخت");
      }
    } catch {
      setPaying(false);
      toast.error("خطا در پردازش. لطفاً دوباره تلاش کنید.");
    }
  };

  return (
    <div ref={root} className="space-y-5">
      <Link
        href={"/account/orders" as Route}
        className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-2 text-xs font-bold text-text-secondary ring-1 ring-border/70 transition-colors hover:text-primary"
      >
        <ChevronRight className="size-4" aria-hidden />
        بازگشت به سفارش‌ها
      </Link>

      {/* Header */}
      <section
        data-reveal
        className="relative isolate overflow-hidden rounded-[1.8rem] p-5 text-white sm:p-7"
        style={{ background: "linear-gradient(135deg, #2b1405 0%, #1c0e05 60%, #3a1d08 100%)" }}
      >
        <div aria-hidden className="absolute -top-20 -left-16 -z-10 size-56 rounded-full bg-gold/25 blur-3xl" />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-gold-light/80">شماره سفارش</p>
            <div className="mt-1 flex items-center gap-1">
              <p dir="ltr" className="text-2xl font-black tracking-wide text-white sm:text-3xl">
                {order.orderNumber}
              </p>
              <span className="[&_button]:text-white/60 [&_button:hover]:bg-white/10 [&_button:hover]:text-white">
                <CopyButton value={order.orderNumber} label="کپی شماره سفارش" />
              </span>
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-white/60">
              <CalendarDays className="size-3.5" aria-hidden />
              ثبت شده در {formatDate(order.createdAt)}
            </p>
          </div>
          <OrderStatusBadge status={order.status} className="bg-white/95" />
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-white/[0.07] p-3.5 ring-1 ring-white/10">
            <dt className="text-[11px] text-white/55">تعداد کالا</dt>
            <dd className="mt-1 text-lg font-black">{formatNumber(itemCount)}</dd>
          </div>
          <div className="rounded-2xl bg-white/[0.07] p-3.5 ring-1 ring-white/10">
            <dt className="text-[11px] text-white/55">مبلغ نهایی</dt>
            <dd className="mt-1 text-lg font-black text-gold-light">
              {formatNumber(order.total)} <span className="text-[11px] font-medium text-white/55">تومان</span>
            </dd>
          </div>
          {savings > 0 ? (
            <div className="col-span-2 rounded-2xl bg-white/[0.07] p-3.5 ring-1 ring-white/10 sm:col-span-1">
              <dt className="text-[11px] text-white/55">سود شما از این خرید</dt>
              <dd className="mt-1 text-lg font-black text-[#9be3b4]">
                {formatNumber(savings)} <span className="text-[11px] font-medium text-white/55">تومان</span>
              </dd>
            </div>
          ) : null}
        </dl>
      </section>

      {/* Stepper */}
      <section data-reveal className={CARD}>
        <CardTitle icon={Truck}>وضعیت سفارش</CardTitle>
        <OrderTimeline status={order.status} />
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Items */}
        <section data-reveal className={CARD}>
          <CardTitle icon={ReceiptText}>
            محصولات سفارش
            <span className="rounded-full bg-surface-secondary px-2 py-0.5 text-[11px] font-bold text-text-secondary">
              {formatNumber(order.items.length)}
            </span>
          </CardTitle>
          <ul className="divide-y divide-dashed divide-border/80">
            {order.items.map((item) => {
              const unitFinal = item.unitPrice - item.unitDiscount;
              return (
                <li key={item.id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                  <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl bg-surface-secondary ring-1 ring-border/50">
                    {item.image ? (
                      <Image src={item.image} alt={item.name} fill sizes="80px" className="object-cover" />
                    ) : null}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-sm leading-6 font-bold text-text">{item.name}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {(item.options ?? []).map((option) => (
                          <span
                            key={option.name}
                            className="inline-flex items-center gap-1 rounded-lg bg-surface-secondary/80 px-2 py-0.5 text-[11px] font-semibold text-text-secondary"
                          >
                            {option.hex ? (
                              <span
                                className="size-2.5 rounded-full ring-1 ring-black/15"
                                style={{ backgroundColor: option.hex }}
                                aria-hidden
                              />
                            ) : null}
                            {option.name} {option.value}
                          </span>
                        ))}
                        <span className="rounded-lg bg-surface-secondary/80 px-2 py-0.5 text-[11px] font-semibold text-text-secondary">
                          {formatNumber(item.quantity)} عدد
                        </span>
                      </div>
                    </div>
                    <div className="shrink-0 sm:text-left">
                      {item.unitDiscount > 0 ? (
                        <p className="text-[11px] text-text-muted line-through">{formatPrice(item.unitPrice * item.quantity)}</p>
                      ) : null}
                      <p className="text-sm font-black text-primary">{formatPrice(unitFinal * item.quantity)}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Sidebar */}
        <div className="space-y-5">
          <section data-reveal className={CARD}>
            <CardTitle icon={CreditCard}>خلاصه پرداخت</CardTitle>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-text-secondary">جمع کالاها</dt>
                <dd className="font-semibold text-text">{formatPrice(order.subtotal)}</dd>
              </div>
              {order.discountTotal > 0 ? (
                <div className="flex justify-between text-success">
                  <dt>تخفیف</dt>
                  <dd className="font-semibold">−{formatPrice(order.discountTotal)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between">
                <dt className="text-text-secondary">هزینه ارسال</dt>
                <dd className="font-semibold text-text">
                  {order.shippingCost === 0 ? "رایگان" : formatPrice(order.shippingCost)}
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-dashed border-border pt-3">
                <dt className="font-bold text-text">مبلغ نهایی</dt>
                <dd className="text-lg font-black text-primary">{formatPrice(order.total)}</dd>
              </div>
            </dl>

            {order.paymentRefId ? (
              <div className="mt-4 space-y-1.5 rounded-2xl bg-success-light p-3.5 text-xs text-success ring-1 ring-success/15">
                <div className="space-y-1">
                  <span className="block font-semibold">کد رهگیری پرداخت</span>
                  <span className="block font-mono font-bold break-all" dir="ltr">{order.paymentRefId}</span>
                </div>
                {order.paymentCardPan ? (
                  <div className="flex items-center justify-between gap-2 opacity-80">
                    <span>شماره کارت</span>
                    <span className="font-mono" dir="ltr">{order.paymentCardPan}</span>
                  </div>
                ) : null}
              </div>
            ) : null}

            {needsPayment ? (
              <button
                type="button"
                onClick={handlePay}
                disabled={paying}
                className="group relative mt-5 flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-l from-gold via-gold-light to-gold text-sm font-extrabold text-primary shadow-gold transition-all hover:brightness-105 focus-visible:ring-2 focus-visible:ring-gold-dark focus-visible:outline-none disabled:cursor-wait disabled:opacity-80"
              >
                <span aria-hidden className="shine-sweep absolute inset-y-0 left-0 w-1/3 bg-white/40" />
                {paying ? (
                  <>
                    <Loader2 className="relative size-4 animate-spin" aria-hidden />
                    <span className="relative">در حال اتصال به درگاه...</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="relative size-4" aria-hidden />
                    <span className="relative">پرداخت {formatPrice(order.total)}</span>
                  </>
                )}
              </button>
            ) : null}
          </section>

          <section data-reveal className={CARD}>
            <CardTitle icon={MapPin}>آدرس تحویل</CardTitle>
            <p className="text-sm leading-7 text-text">{order.shippingAddress.fullAddress}</p>
            <p className="mt-1 text-xs text-text-muted">
              {order.shippingAddress.city}، {order.shippingAddress.province}
              {order.shippingAddress.postalCode ? (
                <>
                  {" "}— کدپستی <span dir="ltr">{order.shippingAddress.postalCode}</span>
                </>
              ) : null}
            </p>
            {order.shippingAddress.receiverName || order.shippingAddress.receiverPhone ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {order.shippingAddress.receiverName ? (
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-surface-secondary/70 px-2.5 py-1.5 text-xs font-semibold text-text-secondary">
                    <UserRound className="size-3.5" aria-hidden />
                    {order.shippingAddress.receiverName}
                  </span>
                ) : null}
                {order.shippingAddress.receiverPhone ? (
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-surface-secondary/70 px-2.5 py-1.5 text-xs font-semibold text-text-secondary">
                    <Phone className="size-3.5" aria-hidden />
                    <span dir="ltr">{order.shippingAddress.receiverPhone}</span>
                  </span>
                ) : null}
              </div>
            ) : null}
          </section>

          {order.trackNo ? (
            <section data-reveal className={CARD}>
              <CardTitle icon={Truck}>کد رهگیری پستی</CardTitle>
              <div className="flex items-center justify-between gap-2 rounded-2xl bg-surface-secondary/60 px-4 py-3">
                <p dir="ltr" className="font-mono text-sm font-bold text-text">{order.trackNo}</p>
                <CopyButton value={order.trackNo} label="کپی کد رهگیری" />
              </div>
              <p className="mt-2 text-xs leading-6 text-text-muted">
                سفارش شما ارسال شده و با این کد می‌توانید وضعیت مرسوله را پیگیری کنید.
              </p>
            </section>
          ) : null}

          {order.customerNote ? (
            <section data-reveal className={CARD}>
              <CardTitle icon={StickyNote}>یادداشت شما</CardTitle>
              <p className="text-sm leading-7 text-text-secondary">{order.customerNote}</p>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
