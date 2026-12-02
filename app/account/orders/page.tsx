"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Route } from "next";
import { PackageSearch, Search, ShoppingBag, X } from "lucide-react";
import { OrderCard } from "@/components/account/order-card";
import { AccountOrdersSkeleton } from "@/components/account/account-skeletons";
import { EmptyState } from "@/components/feedback/empty-state";
import { useHydrated } from "@/hooks/use-hydrated";
import { useStaggerReveal } from "@/hooks/use-stagger-reveal";
import { formatNumber } from "@/lib/format";
import { cn, toEnglishDigits } from "@/lib/utils";
import type { OrderStatus } from "@/types";

type ApiOrder = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  total: number;
  createdAt: string;
  items: { id: string; name: string; image: string; quantity: number }[];
};

type TabKey = "all" | "processing" | "shipped" | "delivered" | "cancelled";

const TABS: { key: TabKey; label: string; match: (s: OrderStatus) => boolean }[] = [
  { key: "all", label: "همه", match: () => true },
  { key: "processing", label: "جاری", match: (s) => s === "processing" || s === "pending" },
  { key: "shipped", label: "ارسال‌شده", match: (s) => s === "shipped" },
  { key: "delivered", label: "تحویل‌شده", match: (s) => s === "delivered" },
  { key: "cancelled", label: "لغو / مرجوع", match: (s) => s === "cancelled" || s === "returned" },
];

export default function AccountOrders() {
  const hydrated = useHydrated();
  const listRef = useRef<HTMLDivElement>(null);
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  // Deep link from the dashboard stats, e.g. /account/orders?tab=delivered
  const [tab, setTab] = useState<TabKey>(() => {
    if (typeof window === "undefined") return "all";
    const initial = new URLSearchParams(window.location.search).get("tab");
    return TABS.some((t) => t.key === initial) ? (initial as TabKey) : "all";
  });
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/orders");
        const data = await res.json();
        if (cancelled) return;
        if (data.success) setOrders(data.data);
        else setFailed(true);
      } catch {
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrated]);

  const counts = useMemo(
    () =>
      Object.fromEntries(
        TABS.map((t) => [t.key, orders.filter((o) => t.match(o.status)).length]),
      ) as Record<TabKey, number>,
    [orders],
  );

  const q = toEnglishDigits(query.trim()).toLowerCase();
  const activeTab = TABS.find((t) => t.key === tab) ?? TABS[0]!;
  const filtered = orders.filter(
    (o) => activeTab.match(o.status) && (!q || o.orderNumber.toLowerCase().includes(q)),
  );

  useStaggerReveal(listRef, [loading, tab, q]);

  if (!hydrated || loading) return <AccountOrdersSkeleton />;

  if (failed) {
    return (
      <div className="rounded-[1.6rem] bg-surface ring-1 ring-border/60">
        <EmptyState
          icon={PackageSearch}
          title="دریافت سفارش‌ها ممکن نشد"
          description="اتصال را بررسی کنید و صفحه را دوباره بارگذاری کنید."
        />
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="rounded-[1.6rem] bg-surface ring-1 ring-border/60">
        <EmptyState
          icon={ShoppingBag}
          title="هنوز سفارشی ثبت نکرده‌اید"
          description="اولین خریدتان را انجام دهید؛ وضعیت سفارش‌ها اینجا نمایش داده می‌شود."
          action={
            <Link
              href={"/products" as Route}
              className="inline-flex h-11 items-center rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover"
            >
              شروع خرید
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div ref={listRef} className="space-y-5">
      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="فیلتر وضعیت سفارش"
          className="scrollbar-hide -mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0"
        >
          {TABS.map((t) => {
            const active = t.key === tab;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.key)}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[13px] font-bold whitespace-nowrap ring-1 transition-all duration-300 focus-visible:ring-2 focus-visible:ring-gold-dark focus-visible:outline-none",
                  active
                    ? "bg-primary text-primary-foreground shadow-soft ring-primary"
                    : "bg-surface text-text-secondary ring-border/70 hover:text-primary",
                )}
              >
                {t.label}
                <span
                  className={cn(
                    "min-w-5 rounded-full px-1.5 text-center text-[10px] leading-5",
                    active ? "bg-gold text-primary" : "bg-surface-secondary text-text-muted",
                  )}
                >
                  {formatNumber(counts[t.key])}
                </span>
              </button>
            );
          })}
        </div>

        <label className="relative block sm:w-60">
          <span className="sr-only">جستجوی شماره سفارش</span>
          <Search className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-text-muted" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجوی شماره سفارش"
            className="h-11 w-full rounded-full border border-border bg-surface pr-10 pl-10 text-sm outline-none transition-all placeholder:text-text-muted focus:border-gold-dark focus:ring-4 focus:ring-gold/15"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="پاک کردن جستجو"
              className="absolute top-1/2 left-2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-text-muted hover:bg-surface-secondary hover:text-text"
            >
              <X className="size-4" />
            </button>
          ) : null}
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[1.6rem] bg-surface ring-1 ring-border/60">
          <EmptyState
            icon={PackageSearch}
            title={q ? "سفارشی با این شماره پیدا نشد" : "سفارشی با این وضعیت ندارید"}
            description={q ? "شماره سفارش را بررسی کنید یا فیلتر را تغییر دهید." : "از فیلترهای دیگر استفاده کنید."}
          />
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filtered.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}
