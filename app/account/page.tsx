"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Route } from "next";
import type { LucideIcon } from "lucide-react";
import {
  ArrowLeft,
  ArrowUpLeft,
  CheckCircle2,
  ChevronLeft,
  Clock,
  CreditCard,
  Heart,
  KeyRound,
  MapPin,
  Package,
  Plus,
  ShoppingBag,
  UserRound,
} from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { useWishlistStore } from "@/stores/wishlist-store";
import { useHydrated } from "@/hooks/use-hydrated";
import { useStaggerReveal } from "@/hooks/use-stagger-reveal";
import { OrderStatusBadge } from "@/components/account/order-status-badge";
import { AccountDashboardSkeleton } from "@/components/account/account-skeletons";
import { formatDate, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types";

type ApiOrder = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  total: number;
  createdAt: string;
  items: { id: string; name: string; image: string; quantity: number }[];
};

type ApiAddress = {
  id: string;
  title: string;
  provinceName: string;
  cityName: string;
  fullAddress: string;
  receiverName?: string | null;
  isDefault: boolean;
};

const PAID: OrderStatus[] = ["processing", "shipped", "delivered"];

function greeting(hour: number): string {
  if (hour >= 5 && hour < 11) return "صبح بخیر";
  if (hour >= 11 && hour < 15) return "ظهر بخیر";
  if (hour >= 15 && hour < 19) return "عصر بخیر";
  return "شب بخیر";
}

const CARD = "rounded-[1.6rem] bg-surface ring-1 ring-border/60";

export default function AccountDashboard() {
  const user = useAuthStore((s) => s.user);
  const wishlistIds = useWishlistStore((s) => s.productIds);
  const hydrated = useHydrated();
  const root = useRef<HTMLDivElement>(null);
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [address, setAddress] = useState<ApiAddress | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    (async () => {
      const [ordersRes, addressesRes] = await Promise.allSettled([
        fetch("/api/orders").then((r) => r.json()),
        fetch("/api/addresses").then((r) => r.json()),
      ]);
      if (cancelled) return;
      if (ordersRes.status === "fulfilled" && ordersRes.value.success) {
        setOrders(ordersRes.value.data);
      }
      if (addressesRes.status === "fulfilled" && addressesRes.value.success) {
        const list = addressesRes.value.data as ApiAddress[];
        setAddress(list.find((a) => a.isDefault) ?? list[0] ?? null);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrated]);

  useStaggerReveal(root, [loading]);

  if (!hydrated || loading) return <AccountDashboardSkeleton />;

  const firstName = user?.name?.trim().split(/\s+/)[0] ?? "";
  const inProgress = orders.filter((o) => o.status === "pending" || o.status === "processing").length;
  const delivered = orders.filter((o) => o.status === "delivered").length;
  const awaitingPayment = orders.filter((o) => o.status === "pending");
  const totalSpent = orders.filter((o) => PAID.includes(o.status)).reduce((sum, o) => sum + o.total, 0);
  const recent = orders.slice(0, 4);

  const stats: { label: string; value: number; icon: LucideIcon; tone: string; href: string }[] = [
    { label: "کل سفارش‌ها", value: orders.length, icon: Package, tone: "bg-primary text-primary-foreground", href: "/account/orders" },
    { label: "سفارش‌های جاری", value: inProgress, icon: Clock, tone: "bg-info-light text-info", href: "/account/orders?tab=processing" },
    { label: "تحویل‌شده", value: delivered, icon: CheckCircle2, tone: "bg-success-light text-success", href: "/account/orders?tab=delivered" },
    { label: "علاقه‌مندی‌ها", value: wishlistIds.length, icon: Heart, tone: "bg-destructive-light text-destructive", href: "/account/wishlist" },
  ];

  return (
    <div ref={root} className="space-y-6">
      {/* ---------- Welcome ---------- */}
      <section
        data-reveal
        className="relative isolate overflow-hidden rounded-[1.8rem] p-6 text-white shadow-[0_30px_70px_-40px_rgb(28_14_5/0.95)] sm:p-8"
        style={{ background: "linear-gradient(120deg, #1c0e05 0%, #2b1405 55%, #4a250b 100%)" }}
      >
        <div
          aria-hidden
          className="absolute inset-y-0 left-0 -z-10 hidden w-[55%] sm:block"
          style={{
            maskImage: "linear-gradient(to right, black 15%, transparent 95%)",
            WebkitMaskImage: "linear-gradient(to right, black 15%, transparent 95%)",
          }}
        >
          <Image
            src="/images/editorial-coat.jpg"
            alt=""
            fill
            sizes="420px"
            className="object-cover object-[center_20%] opacity-55"
          />
        </div>
        <div aria-hidden className="absolute -top-24 right-10 -z-10 size-64 rounded-full bg-gold/25 blur-3xl" />

        <div className="max-w-lg">
          <p className="text-sm font-semibold text-gold-light/90">{greeting(new Date().getHours())}</p>
          <h2 className="mt-1 text-2xl leading-tight font-black text-white sm:text-[2rem]">
            {firstName ? `${firstName} عزیز، خوش آمدید` : "خوش آمدید"}
          </h2>
          <p className="mt-2 text-sm leading-7 text-white/65">
            سفارش‌ها، آدرس‌ها و علاقه‌مندی‌هایتان همه این‌جاست. از همین‌جا خریدتان را ادامه دهید.
          </p>

          {totalSpent > 0 ? (
            <div className="mt-5 inline-flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-2.5 ring-1 ring-white/15 backdrop-blur">
              <span className="text-xs text-white/60">مجموع خریدهای شما</span>
              <span className="text-base font-black text-gold-light">
                {formatNumber(totalSpent)} <span className="text-[11px] font-medium text-white/55">تومان</span>
              </span>
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap gap-2.5">
            <Link
              href={"/products" as Route}
              className="group inline-flex h-11 items-center gap-2 rounded-full bg-gold px-5 text-sm font-extrabold text-primary shadow-gold transition-all hover:bg-gold-light focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
            >
              <ShoppingBag className="size-4" aria-hidden />
              ادامه خرید
              <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" aria-hidden />
            </Link>
            <Link
              href={"/account/orders" as Route}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-white/10 px-5 text-sm font-bold text-white ring-1 ring-white/20 backdrop-blur transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
            >
              <Package className="size-4" aria-hidden />
              پیگیری سفارش‌ها
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- Unpaid orders nudge ---------- */}
      {awaitingPayment.length > 0 ? (
        <Link
          data-reveal
          href={`/account/orders/${awaitingPayment[0]!.id}` as Route}
          className="group flex items-center gap-4 rounded-[1.4rem] bg-warning-light p-4 ring-1 ring-warning/20 transition-all hover:ring-warning/40"
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-warning text-white">
            <CreditCard className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold text-warning">
              {formatNumber(awaitingPayment.length)} سفارش در انتظار پرداخت دارید
            </p>
            <p className="mt-0.5 text-xs text-text-secondary">برای نهایی شدن سفارش، پرداخت را تکمیل کنید.</p>
          </div>
          <ChevronLeft className="size-5 shrink-0 text-warning transition-transform group-hover:-translate-x-1" aria-hidden />
        </Link>
      ) : null}

      {/* ---------- Stats ---------- */}
      <section aria-label="آمار حساب" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, tone, href }) => (
          <Link
            key={label}
            data-reveal
            href={href as Route}
            className={cn(
              CARD,
              "group relative isolate overflow-hidden p-4 transition-all duration-500 ease-out-expo hover:-translate-y-1 hover:shadow-[0_24px_50px_-30px_rgb(80_41_9/0.45)] hover:ring-gold/50 focus-visible:ring-2 focus-visible:ring-gold-dark focus-visible:outline-none sm:p-5",
            )}
          >
            <Icon aria-hidden className="absolute -bottom-5 -left-5 -z-10 size-24 text-text/[0.04] transition-transform duration-700 group-hover:scale-110 group-hover:-rotate-12" />
            <div className="flex items-start justify-between">
              <span className={cn("grid size-11 place-items-center rounded-2xl shadow-soft", tone)}>
                <Icon className="size-5" aria-hidden />
              </span>
              <ArrowUpLeft className="size-4 text-text-muted opacity-0 transition-all duration-300 group-hover:opacity-100" aria-hidden />
            </div>
            <p className="mt-4 text-3xl font-black text-text" data-count={value}>
              {formatNumber(value)}
            </p>
            <p className="mt-0.5 text-xs font-semibold text-text-secondary">{label}</p>
          </Link>
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* ---------- Recent orders ---------- */}
        <section data-reveal className={cn(CARD, "p-4 sm:p-5 xl:col-span-2")} aria-labelledby="recent-orders">
          <div className="mb-3 flex items-center justify-between px-1">
            <h2 id="recent-orders" className="text-base font-extrabold text-text">
              آخرین سفارش‌ها
            </h2>
            {orders.length > 0 ? (
              <Link
                href={"/account/orders" as Route}
                className="inline-flex items-center gap-1 text-xs font-bold text-gold-dark hover:text-primary"
              >
                مشاهده همه
                <ChevronLeft className="size-4" aria-hidden />
              </Link>
            ) : null}
          </div>

          {recent.length > 0 ? (
            <ul className="space-y-1">
              {recent.map((order) => {
                const count = order.items.reduce((n, i) => n + (i.quantity ?? 1), 0);
                return (
                  <li key={order.id}>
                    <Link
                      href={`/account/orders/${order.id}` as Route}
                      className="group flex items-center gap-3 rounded-2xl p-2.5 transition-colors hover:bg-surface-secondary/50 focus-visible:ring-2 focus-visible:ring-gold-dark focus-visible:outline-none"
                    >
                      <div className="flex shrink-0">
                        {order.items.slice(0, 3).map((item, i) => (
                          <span
                            key={item.id}
                            className={cn(
                              "relative size-12 overflow-hidden rounded-xl bg-surface-secondary ring-2 ring-surface",
                              i > 0 && "-ms-4 hidden sm:block",
                            )}
                          >
                            {item.image ? (
                              <Image src={item.image} alt="" fill sizes="48px" className="object-cover" />
                            ) : null}
                          </span>
                        ))}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-text">
                          سفارش <span dir="ltr">{order.orderNumber}</span>
                        </p>
                        <p className="mt-0.5 truncate text-xs text-text-muted">
                          {formatDate(order.createdAt)} · {formatNumber(count)} کالا
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <OrderStatusBadge status={order.status} />
                        <p className="text-xs font-black text-primary">
                          {formatNumber(order.total)}{" "}
                          <span className="text-[10px] font-medium text-text-muted">تومان</span>
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-2xl bg-surface-secondary/40 px-6 py-10 text-center">
              <span className="grid size-14 place-items-center rounded-full bg-gold-light/60 text-gold-dark">
                <ShoppingBag className="size-6" aria-hidden />
              </span>
              <p className="text-sm font-bold text-text">هنوز سفارشی ثبت نکرده‌اید</p>
              <Link
                href={"/products" as Route}
                className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-xs font-bold text-primary-foreground hover:bg-primary-hover"
              >
                شروع خرید
              </Link>
            </div>
          )}
        </section>

        {/* ---------- Side column ---------- */}
        <div className="space-y-6">
          <section data-reveal className={cn(CARD, "p-5")} aria-labelledby="default-address">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="default-address" className="text-base font-extrabold text-text">
                آدرس پیش‌فرض
              </h2>
              <Link
                href={"/account/addresses" as Route}
                className="text-xs font-bold text-gold-dark hover:text-primary"
              >
                مدیریت
              </Link>
            </div>
            {address ? (
              <div className="flex gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-gold-light/60 text-gold-dark">
                  <MapPin className="size-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-text">{address.title}</p>
                  <p className="mt-1 line-clamp-2 text-xs leading-6 text-text-secondary">{address.fullAddress}</p>
                  <p className="mt-1 text-[11px] text-text-muted">
                    {address.cityName}، {address.provinceName}
                  </p>
                </div>
              </div>
            ) : (
              <Link
                href={"/account/addresses" as Route}
                className="flex items-center gap-3 rounded-2xl border border-dashed border-gold-dark/40 p-4 text-sm font-bold text-gold-dark transition-colors hover:bg-gold-light/20"
              >
                <Plus className="size-5" aria-hidden />
                افزودن اولین آدرس
              </Link>
            )}
          </section>

          <nav data-reveal aria-label="دسترسی سریع" className={cn(CARD, "p-2")}>
            {[
              { href: "/account/profile", label: "ویرایش اطلاعات حساب", icon: UserRound },
              { href: "/account/profile#security", label: "تغییر گذرواژه", icon: KeyRound },
              { href: "/account/wishlist", label: "علاقه‌مندی‌های من", icon: Heart },
            ].map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href as Route}
                className="group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-bold text-text transition-colors hover:bg-surface-secondary/60 focus-visible:ring-2 focus-visible:ring-gold-dark focus-visible:outline-none"
              >
                <span className="grid size-9 place-items-center rounded-xl bg-surface-secondary/80 text-text-secondary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="flex-1">{label}</span>
                <ChevronLeft className="size-4 text-text-muted transition-transform group-hover:-translate-x-1" aria-hidden />
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </div>
  );
}
