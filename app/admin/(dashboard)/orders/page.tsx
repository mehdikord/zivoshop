"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDownWideNarrow,
  CalendarRange,
  Check,
  ChevronDown,
  Clock,
  Copy,
  CreditCard,
  Download,
  Eye,
  Filter,
  Inbox,
  Loader2,
  MapPin,
  MoreVertical,
  Package,
  Phone,
  Printer,
  RefreshCw,
  Search,
  ShoppingBag,
  Truck,
  User,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Pagination } from "@/components/ui/pagination";
import { JalaliCalendar } from "@/components/ui/jalali-calendar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { OrderStatusDialog } from "@/components/admin/forms/order-status-dialog";
import {
  PaidPill,
  StatusPill,
  copyText,
  formatFaNumber,
  formatTime,
  formatToman,
  getStatusMeta,
  initialOf,
} from "@/components/admin/orders/order-ui";
import { cn, formatRelativeTime } from "@/lib/utils";
import { formatCompactNumber } from "@/lib/format";
import { formatJalaliDate, formatJalaliDatePersian, toPersianDigits } from "@/lib/jalali";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  allowedTransitions,
  canTransition,
  isOrderStatus,
  type OrderStatusValue,
} from "@/lib/order-status";

/* -------------------------------------------------------------------------- */
/*                                    Types                                   */
/* -------------------------------------------------------------------------- */

interface OrderRow {
  id: string;
  orderNumber: string;
  status: string;
  total: string;
  receiverName: string;
  receiverPhone: string;
  province?: string;
  city: string;
  trackNo: string | null;
  paidAt: string | null;
  createdAt: string | null;
  userId?: string;
  userName: string | null;
  userMobile: string | null;
  itemCount: number;
  firstItems: Array<{
    productId?: string;
    name: string;
    image?: string | null;
    quantity: number;
    unitPrice: string;
    total: string;
  }>;
}

interface ListMeta {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  statusCounts?: Record<string, number>;
}

interface OrderStats {
  totalOrders: number;
  statusCounts: Record<string, number>;
  totalRevenue: number;
  averageOrderValue: number;
  todayCount: number;
  todayRevenue: number;
  unpaidPending: number;
  last7Days: { date: string; count: number; revenue: number }[];
}

type DatePreset = "all" | "today" | "7d" | "30d" | "custom";
type SortKey = "newest" | "oldest" | "total-desc" | "total-asc";
type PaidFilter = "" | "yes" | "no";

const SORTS: Record<SortKey, { label: string; sortBy: string; sortOrder: "asc" | "desc" }> = {
  newest: { label: "جدیدترین", sortBy: "createdAt", sortOrder: "desc" },
  oldest: { label: "قدیمی‌ترین", sortBy: "createdAt", sortOrder: "asc" },
  "total-desc": { label: "بیشترین مبلغ", sortBy: "total", sortOrder: "desc" },
  "total-asc": { label: "کمترین مبلغ", sortBy: "total", sortOrder: "asc" },
};

const DATE_PRESETS: { key: Exclude<DatePreset, "custom">; label: string }[] = [
  { key: "all", label: "همه" },
  { key: "today", label: "امروز" },
  { key: "7d", label: "۷ روز" },
  { key: "30d", label: "۳۰ روز" },
];

const PAGE_SIZES = [10, 20, 50, 100];
const BULK_TARGETS: OrderStatusValue[] = ["processing", "shipped", "delivered", "cancelled", "returned"];

const selectClass =
  "h-10 rounded-xl border border-border bg-surface ps-3 pe-8 text-sm text-text transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15";

/* -------------------------------------------------------------------------- */
/*                                   Helpers                                  */
/* -------------------------------------------------------------------------- */

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

function presetRange(preset: DatePreset): [Date | null, Date | null] {
  const now = new Date();
  const day = 24 * 60 * 60 * 1000;
  switch (preset) {
    case "today":
      return [startOfDay(now), endOfDay(now)];
    case "7d":
      return [startOfDay(new Date(now.getTime() - 6 * day)), endOfDay(now)];
    case "30d":
      return [startOfDay(new Date(now.getTime() - 29 * day)), endOfDay(now)];
    default:
      return [null, null];
  }
}

function relative(date: string | null): string {
  return toPersianDigits(formatRelativeTime(date));
}

function csvCell(value: string | number): string {
  return `"${String(value).replace(/"/g, '""')}"`;
}

/* -------------------------------------------------------------------------- */
/*                                    Page                                    */
/* -------------------------------------------------------------------------- */

export default function OrdersPage() {
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);

  // Data
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [meta, setMeta] = useState<ListMeta>({ total: 0, page: 1, pageSize: 20, totalPages: 0 });
  const [stats, setStats] = useState<OrderStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Filters
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState<OrderStatusValue | "">("");
  const [preset, setPreset] = useState<DatePreset>("all");
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [paid, setPaid] = useState<PaidFilter>("");
  const [sort, setSort] = useState<SortKey>("newest");
  const [pageSize, setPageSize] = useState(20);
  const [page, setPage] = useState(1);
  const [userFilter, setUserFilter] = useState<string | null>(null);

  // Selection & dialogs
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [statusTarget, setStatusTarget] = useState<{ order: OrderRow; initial: OrderStatusValue | "" } | null>(null);
  const [bulkTarget, setBulkTarget] = useState<OrderStatusValue | null>(null);
  const [bulkNote, setBulkNote] = useState("");
  const [bulkLoading, setBulkLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  /* ------------------------------ URL params ------------------------------ */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const uid = params.get("userId");
    const st = params.get("status");
    /* eslint-disable react-hooks/set-state-in-effect */
    if (uid && /^\d+$/.test(uid)) setUserFilter(uid);
    if (isOrderStatus(st)) setStatus(st);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  /* ------------------------------- Debounce ------------------------------- */
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  /* -------------------------- "/" focuses search -------------------------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* ------------------------------ Query string ----------------------------- */
  const baseQuery = useMemo(() => {
    const params = new URLSearchParams({
      sortBy: SORTS[sort].sortBy,
      sortOrder: SORTS[sort].sortOrder,
    });
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (status) params.set("status", status);
    if (paid) params.set("paid", paid);
    if (userFilter) params.set("userId", userFilter);
    if (startDate) params.set("startDate", startDate.toISOString());
    if (endDate) params.set("endDate", endDate.toISOString());
    return params.toString();
  }, [sort, debouncedSearch, status, paid, userFilter, startDate, endDate]);

  /* -------------------------------- Loading ------------------------------- */
  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true); // eslint-disable-line react-hooks/set-state-in-effect
    fetch(`/api/admin/orders?${baseQuery}&page=${page}&pageSize=${pageSize}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((json) => {
        if (json.success) {
          setOrders(json.data);
          setMeta(json.meta);
          setSelected(new Set());
        } else {
          toast.error(json.message || "خطا در دریافت سفارشات");
        }
      })
      .catch((err: unknown) => {
        if ((err as Error)?.name !== "AbortError") toast.error("خطا در ارتباط با سرور");
      })
      .finally(() => {
        if (!ctrl.signal.aborted) {
          setLoading(false);
          setLoaded(true);
        }
      });
    return () => ctrl.abort();
  }, [baseQuery, page, pageSize, reloadKey]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/orders/stats")
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled && json.success) setStats(json.data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const refresh = useCallback(() => setReloadKey((k) => k + 1), []);

  /* -------------------------------- Filters ------------------------------- */
  const changeStatus = (s: OrderStatusValue | "") => {
    setStatus(s);
    setPage(1);
  };

  const applyPreset = (p: Exclude<DatePreset, "custom">) => {
    const [s, e] = presetRange(p);
    setPreset(p);
    setStartDate(s);
    setEndDate(e);
    setPage(1);
  };

  const hasFilters = Boolean(debouncedSearch || search || status || paid || startDate || endDate || userFilter);

  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setStatus("");
    setPaid("");
    setPreset("all");
    setStartDate(null);
    setEndDate(null);
    setUserFilter(null);
    setPage(1);
  };

  /* ------------------------------- Selection ------------------------------ */
  const allOnPageSelected = orders.length > 0 && orders.every((o) => selected.has(o.id));
  const someSelected = selected.size > 0 && !allOnPageSelected;
  const selectedRows = orders.filter((o) => selected.has(o.id));

  const toggleAll = () => {
    setSelected(allOnPageSelected ? new Set() : new Set(orders.map((o) => o.id)));
  };
  const toggleOne = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  /* --------------------------------- Bulk --------------------------------- */
  const eligibleFor = (target: OrderStatusValue) => selectedRows.filter((o) => canTransition(o.status, target)).length;

  const runBulk = async () => {
    if (!bulkTarget) return;
    setBulkLoading(true);
    try {
      const res = await fetch("/api/admin/orders/bulk-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [...selected], status: bulkTarget, note: bulkNote.trim() || undefined }),
      });
      const json = await res.json();
      if (!json.success) {
        toast.error(json.message || "خطا در تغییر گروهی وضعیت");
        return;
      }
      const updated = json.data.updated as unknown[];
      const failed = json.data.failed as { orderNumber: string | null; message: string }[];
      if (updated.length > 0) {
        toast.success(`${formatFaNumber(updated.length)} سفارش به «${ORDER_STATUS_LABELS[bulkTarget]}» تغییر کرد`);
      }
      if (failed.length > 0) {
        toast.warning(`${formatFaNumber(failed.length)} سفارش تغییر نکرد`, {
          description: failed
            .slice(0, 5)
            .map((f) => `${f.orderNumber ?? "—"}: ${f.message}`)
            .join("\n"),
        });
      }
      setBulkTarget(null);
      setBulkNote("");
      refresh();
    } catch {
      toast.error("خطای شبکه");
    } finally {
      setBulkLoading(false);
    }
  };

  /* --------------------------------- Export -------------------------------- */
  const exportCsv = async () => {
    setExporting(true);
    try {
      let rows: OrderRow[] = [];
      if (selected.size > 0) {
        rows = selectedRows;
      } else {
        for (let p = 1; p <= 50; p++) {
          const res = await fetch(`/api/admin/orders?${baseQuery}&page=${p}&pageSize=100`);
          const json = await res.json();
          if (!json.success) throw new Error(json.message);
          rows = rows.concat(json.data as OrderRow[]);
          if (p >= (json.meta?.totalPages ?? 1)) break;
        }
      }
      if (rows.length === 0) {
        toast.info("سفارشی برای خروجی وجود ندارد");
        return;
      }
      const header = [
        "شماره سفارش",
        "تاریخ",
        "ساعت",
        "وضعیت",
        "پرداخت",
        "نام گیرنده",
        "تلفن",
        "استان",
        "شهر",
        "تعداد اقلام",
        "مبلغ کل (تومان)",
        "کد رهگیری",
      ];
      const lines = rows.map((o) =>
        [
          o.orderNumber,
          formatJalaliDate(o.createdAt),
          o.createdAt ? new Date(o.createdAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "",
          getStatusMeta(o.status).label,
          o.paidAt ? "پرداخت شده" : "پرداخت نشده",
          o.receiverName,
          o.receiverPhone,
          o.province ?? "",
          o.city,
          o.itemCount,
          o.total,
          o.trackNo ?? "",
        ]
          .map(csvCell)
          .join(",")
      );
      const csv = "﻿" + [header.map(csvCell).join(","), ...lines].join("\r\n");
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `orders-${formatJalaliDate(new Date()).replace(/\//g, "-")}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(`خروجی ${formatFaNumber(rows.length)} سفارش آماده شد`);
    } catch {
      toast.error("خطا در تهیه خروجی");
    } finally {
      setExporting(false);
    }
  };

  /* ------------------------------ Row actions ----------------------------- */
  const openDetail = (id: string) => router.push(`/admin/orders/${id}`);
  const printOrder = (id: string) => window.open(`/admin/orders/${id}?print=1`, "_blank", "noopener");

  const counts = meta.statusCounts;
  const from = meta.total === 0 ? 0 : (meta.page - 1) * meta.pageSize + 1;
  const to = Math.min(meta.total, meta.page * meta.pageSize);

  /* -------------------------------------------------------------------------- */
  return (
    <div className="space-y-6">
      {/* ------------------------------- Header ------------------------------- */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[var(--shadow-soft)]">
            <ShoppingBag className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-xl font-bold text-text sm:text-2xl">مدیریت سفارشات</h1>
            <p className="mt-0.5 text-sm text-text-muted">
              پیگیری، پردازش و ارسال سفارش‌های مشتریان
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={refresh} disabled={loading} aria-label="بروزرسانی">
            <RefreshCw className={cn("size-4", loading && "animate-spin motion-reduce:animate-none")} aria-hidden />
            <span className="hidden sm:inline">بروزرسانی</span>
          </Button>
          <Button size="sm" onClick={exportCsv} disabled={exporting}>
            {exporting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Download className="size-4" aria-hidden />}
            {selected.size > 0 ? `خروجی ${formatFaNumber(selected.size)} مورد` : "خروجی اکسل"}
          </Button>
        </div>
      </div>

      {/* --------------------------------- KPIs -------------------------------- */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5 lg:gap-4">
        <KpiCard
          className="col-span-2 lg:col-span-1"
          icon={ShoppingBag}
          label="سفارش‌های امروز"
          value={stats ? formatFaNumber(stats.todayCount) : null}
          sub={stats ? `درآمد امروز: ${formatToman(stats.todayRevenue)}` : null}
          color="var(--primary)"
          soft="var(--surface-secondary)"
        >
          {stats ? <MiniBars days={stats.last7Days} /> : null}
        </KpiCard>
        <KpiCard
          icon={Clock}
          label="در انتظار بررسی"
          value={stats ? formatFaNumber(stats.statusCounts.pending ?? 0) : null}
          sub={stats ? `${formatFaNumber(stats.unpaidPending)} مورد پرداخت نشده` : null}
          color="var(--warning)"
          soft="var(--warning-light)"
          active={status === "pending"}
          onClick={() => changeStatus(status === "pending" ? "" : "pending")}
        />
        <KpiCard
          icon={Package}
          label="در حال پردازش"
          value={stats ? formatFaNumber(stats.statusCounts.processing ?? 0) : null}
          sub="آماده‌سازی برای ارسال"
          color="var(--info)"
          soft="var(--info-light)"
          active={status === "processing"}
          onClick={() => changeStatus(status === "processing" ? "" : "processing")}
        />
        <KpiCard
          icon={Truck}
          label="در مسیر ارسال"
          value={stats ? formatFaNumber(stats.statusCounts.shipped ?? 0) : null}
          sub="منتظر تحویل به مشتری"
          color="var(--gold-dark)"
          soft="color-mix(in srgb, var(--gold-light) 60%, transparent)"
          active={status === "shipped"}
          onClick={() => changeStatus(status === "shipped" ? "" : "shipped")}
        />
        <KpiCard
          className="col-span-2 lg:col-span-1"
          icon={Wallet}
          label="درآمد کل فروش"
          value={stats ? `${formatCompactNumber(stats.totalRevenue)} تومان` : null}
          sub={stats ? `میانگین هر سفارش: ${formatToman(stats.averageOrderValue)}` : null}
          color="var(--success)"
          soft="var(--success-light)"
        />
      </div>

      {/* ------------------------------ Main card ----------------------------- */}
      <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-[var(--shadow-soft)]">
        {/* Status tabs */}
        <div className="scrollbar-hide flex gap-1.5 overflow-x-auto border-b border-border px-4 py-3" role="tablist" aria-label="فیلتر وضعیت">
          <StatusTab label="همه سفارش‌ها" count={counts?.all} active={status === ""} onClick={() => changeStatus("")} />
          {ORDER_STATUSES.map((s) => (
            <StatusTab
              key={s}
              label={ORDER_STATUS_LABELS[s]}
              count={counts?.[s]}
              dot={getStatusMeta(s).color}
              active={status === s}
              onClick={() => changeStatus(s)}
            />
          ))}
        </div>

        {/* Toolbar */}
        <div className="space-y-3 border-b border-border bg-background/40 px-4 py-4">
          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" aria-hidden />
              <input
                ref={searchRef}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="جستجو: شماره سفارش، نام، موبایل، شهر یا کد رهگیری..."
                aria-label="جستجوی سفارش"
                className="h-10 w-full rounded-xl border border-border bg-surface ps-9 pe-16 text-sm text-text placeholder:text-text-muted transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute end-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-text-muted hover:bg-surface-secondary hover:text-text"
                  aria-label="پاک کردن جستجو"
                >
                  <X className="size-4" aria-hidden />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute end-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-border bg-surface-secondary px-1.5 text-[10px] text-text-muted sm:block">
                  /
                </kbd>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:flex">
              <label className="relative">
                <span className="sr-only">وضعیت پرداخت</span>
                <CreditCard className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" aria-hidden />
                <select
                  value={paid}
                  onChange={(e) => {
                    setPaid(e.target.value as PaidFilter);
                    setPage(1);
                  }}
                  className={cn(selectClass, "w-full ps-9 sm:w-40")}
                >
                  <option value="">همه پرداخت‌ها</option>
                  <option value="yes">پرداخت شده</option>
                  <option value="no">پرداخت نشده</option>
                </select>
              </label>
              <label className="relative">
                <span className="sr-only">مرتب‌سازی</span>
                <ArrowDownWideNarrow className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" aria-hidden />
                <select
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value as SortKey);
                    setPage(1);
                  }}
                  className={cn(selectClass, "w-full ps-9 sm:w-40")}
                >
                  {(Object.keys(SORTS) as SortKey[]).map((k) => (
                    <option key={k} value={k}>
                      {SORTS[k].label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="flex items-center gap-2">
              <CalendarRange className="size-4 shrink-0 text-text-muted" aria-hidden />
              <div className="inline-flex rounded-xl border border-border bg-surface p-0.5" role="group" aria-label="بازه زمانی">
                {DATE_PRESETS.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    aria-pressed={preset === p.key}
                    onClick={() => applyPreset(p.key)}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                      preset === p.key ? "bg-primary text-primary-foreground shadow-sm" : "text-text-secondary hover:bg-surface-secondary"
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid flex-1 grid-cols-2 gap-2 sm:max-w-md">
              <JalaliCalendar
                value={startDate}
                onChange={(d) => {
                  setStartDate(d ? startOfDay(d) : null);
                  setPreset("custom");
                  setPage(1);
                }}
                placeholder="از تاریخ"
                className="h-10 rounded-xl"
              />
              <JalaliCalendar
                value={endDate}
                onChange={(d) => {
                  setEndDate(d ? endOfDay(d) : null);
                  setPreset("custom");
                  setPage(1);
                }}
                placeholder="تا تاریخ"
                className="h-10 rounded-xl"
              />
            </div>
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 self-start rounded-lg px-2.5 py-1.5 text-xs font-medium text-text-muted transition-colors hover:bg-destructive-light hover:text-destructive lg:ms-auto lg:self-auto"
              >
                <X className="size-3.5" aria-hidden />
                پاک کردن فیلترها
              </button>
            ) : null}
          </div>

          {userFilter ? (
            <div className="flex">
              <span className="inline-flex items-center gap-2 rounded-full border border-gold-dark/30 bg-gold-light/40 py-1 ps-3 pe-1 text-xs text-primary">
                <User className="size-3.5" aria-hidden />
                فقط سفارش‌های یک مشتری
                <button
                  type="button"
                  onClick={() => {
                    setUserFilter(null);
                    setPage(1);
                  }}
                  className="flex size-5 items-center justify-center rounded-full hover:bg-gold-light"
                  aria-label="حذف فیلتر مشتری"
                >
                  <X className="size-3" aria-hidden />
                </button>
              </span>
            </div>
          ) : null}
        </div>

        {/* Bulk bar */}
        {selected.size > 0 ? (
          <div className="flex flex-wrap items-center gap-2 border-b border-border bg-gold-light/25 px-4 py-2.5">
            <span className="flex items-center gap-2 text-sm font-medium text-text">
              <span className="flex size-6 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                {formatFaNumber(selected.size)}
              </span>
              سفارش انتخاب شده
            </span>
            <div className="ms-auto flex flex-wrap items-center gap-2">
              <DropdownMenu dir="rtl">
                <DropdownMenuTrigger asChild>
                  <Button size="sm" variant="outline" className="bg-surface">
                    <Filter className="size-4" aria-hidden />
                    تغییر وضعیت گروهی
                    <ChevronDown className="size-3.5" aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-56">
                  <DropdownMenuLabel className="text-xs text-text-muted">انتقال سفارش‌های انتخابی به</DropdownMenuLabel>
                  {BULK_TARGETS.map((s) => {
                    const eligible = eligibleFor(s);
                    const m = getStatusMeta(s);
                    const Icon = m.icon;
                    return (
                      <DropdownMenuItem key={s} disabled={eligible === 0} onSelect={() => setBulkTarget(s)}>
                        <Icon className="size-4" style={{ color: m.color }} aria-hidden />
                        {m.label}
                        <span className="ms-auto text-[11px] text-text-muted">
                          {formatFaNumber(eligible)} مجاز
                        </span>
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuContent>
              </DropdownMenu>
              <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
                لغو انتخاب
              </Button>
            </div>
          </div>
        ) : null}

        {/* Content */}
        {loading && !loaded ? (
          <ListSkeleton />
        ) : orders.length === 0 ? (
          <EmptyState filtered={hasFilters} onClear={clearFilters} />
        ) : (
          <div className={cn("transition-opacity", loading && "pointer-events-none opacity-60")} aria-busy={loading}>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[920px] text-sm">
                <thead>
                  <tr className="border-b border-border bg-surface-secondary/50 text-xs text-text-secondary">
                    <th className="w-12 px-4 py-3 text-start">
                      <Checkbox
                        checked={allOnPageSelected ? true : someSelected ? "indeterminate" : false}
                        onCheckedChange={toggleAll}
                        aria-label="انتخاب همه"
                      />
                    </th>
                    <th className="px-3 py-3 text-start font-semibold">سفارش</th>
                    <th className="px-3 py-3 text-start font-semibold">مشتری</th>
                    <th className="px-3 py-3 text-start font-semibold">اقلام</th>
                    <th className="px-3 py-3 text-start font-semibold">
                      <SortHeader
                        label="مبلغ"
                        active={sort === "total-desc" || sort === "total-asc"}
                        asc={sort === "total-asc"}
                        onClick={() => {
                          setSort(sort === "total-desc" ? "total-asc" : "total-desc");
                          setPage(1);
                        }}
                      />
                    </th>
                    <th className="px-3 py-3 text-start font-semibold">
                      <SortHeader
                        label="تاریخ"
                        active={sort === "newest" || sort === "oldest"}
                        asc={sort === "oldest"}
                        onClick={() => {
                          setSort(sort === "newest" ? "oldest" : "newest");
                          setPage(1);
                        }}
                      />
                    </th>
                    <th className="px-3 py-3 text-start font-semibold">وضعیت</th>
                    <th className="w-14 px-3 py-3" aria-label="عملیات" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {orders.map((o) => {
                    const isSel = selected.has(o.id);
                    return (
                      <tr
                        key={o.id}
                        onClick={() => openDetail(o.id)}
                        className={cn(
                          "group cursor-pointer transition-colors hover:bg-surface-secondary/40",
                          isSel && "bg-gold-light/20 hover:bg-gold-light/30"
                        )}
                      >
                        <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                          <Checkbox checked={isSel} onCheckedChange={() => toggleOne(o.id)} aria-label={`انتخاب سفارش ${o.orderNumber}`} />
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="flex items-center gap-1">
                            <Link
                              href={`/admin/orders/${o.id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="font-mono text-[13px] font-bold text-text hover:text-primary hover:underline"
                              dir="ltr"
                            >
                              #{o.orderNumber}
                            </Link>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                copyText(o.orderNumber, "شماره سفارش");
                              }}
                              className="rounded-md p-1 text-text-muted opacity-0 transition-opacity hover:bg-surface-secondary hover:text-text focus-visible:opacity-100 group-hover:opacity-100"
                              aria-label="کپی شماره سفارش"
                            >
                              <Copy className="size-3.5" aria-hidden />
                            </button>
                          </div>
                          <div className="mt-1 flex items-center gap-1 text-[11px] text-text-muted">
                            <MapPin className="size-3" aria-hidden />
                            {o.city || "—"}
                            {o.trackNo ? (
                              <span className="ms-1 inline-flex items-center gap-0.5 text-info" title={`کد رهگیری: ${o.trackNo}`}>
                                <Truck className="size-3" aria-hidden />
                                رهگیری
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={o.receiverName || o.userName} />
                            <div className="min-w-0">
                              <p className="max-w-[160px] truncate font-medium text-text">{o.receiverName || o.userName || "—"}</p>
                              <p className="text-xs text-text-muted" dir="ltr">
                                {o.receiverPhone}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <ItemStack items={o.firstItems} count={o.itemCount} />
                        </td>
                        <td className="px-3 py-3.5">
                          <p className="whitespace-nowrap font-bold text-text">{formatToman(o.total)}</p>
                          <PaidPill paidAt={o.paidAt} className="mt-1" />
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5">
                          <p className="text-text">{formatJalaliDatePersian(o.createdAt)}</p>
                          <p className="mt-0.5 text-[11px] text-text-muted">
                            {formatTime(o.createdAt)} · {relative(o.createdAt)}
                          </p>
                        </td>
                        <td className="px-3 py-3.5">
                          <StatusPill status={o.status} />
                        </td>
                        <td className="px-3 py-3.5" onClick={(e) => e.stopPropagation()}>
                          <RowActions
                            order={o}
                            onView={() => openDetail(o.id)}
                            onStatus={(initial) => setStatusTarget({ order: o, initial })}
                            onPrint={() => printOrder(o.id)}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-border md:hidden">
              {orders.map((o) => {
                const isSel = selected.has(o.id);
                return (
                  <li key={o.id} className={cn("p-4", isSel && "bg-gold-light/20")}>
                    <div className="flex items-start gap-3">
                      <Checkbox
                        className="mt-1"
                        checked={isSel}
                        onCheckedChange={() => toggleOne(o.id)}
                        aria-label={`انتخاب سفارش ${o.orderNumber}`}
                      />
                      <button type="button" onClick={() => openDetail(o.id)} className="min-w-0 flex-1 text-start">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-sm font-bold text-text" dir="ltr">
                            #{o.orderNumber}
                          </span>
                          <StatusPill status={o.status} />
                        </div>
                        <div className="mt-2 flex items-center gap-2 text-xs text-text-secondary">
                          <User className="size-3.5 text-text-muted" aria-hidden />
                          <span className="truncate">{o.receiverName || "—"}</span>
                          <span className="text-text-muted">·</span>
                          <span className="text-text-muted">{o.city}</span>
                        </div>
                        <div className="mt-3 flex items-end justify-between gap-2">
                          <ItemStack items={o.firstItems} count={o.itemCount} />
                          <div className="text-end">
                            <p className="text-sm font-bold text-text">{formatToman(o.total)}</p>
                            <p className="mt-0.5 text-[11px] text-text-muted">
                              {formatJalaliDatePersian(o.createdAt)} · {relative(o.createdAt)}
                            </p>
                          </div>
                        </div>
                      </button>
                      <RowActions
                        order={o}
                        onView={() => openDetail(o.id)}
                        onStatus={(initial) => setStatusTarget({ order: o, initial })}
                        onPrint={() => printOrder(o.id)}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Footer */}
        {orders.length > 0 ? (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-border bg-background/40 px-4 py-3 sm:flex-row">
            <div className="flex items-center gap-3 text-sm text-text-muted">
              <span>
                نمایش <span className="font-medium text-text">{formatFaNumber(from)}</span> تا{" "}
                <span className="font-medium text-text">{formatFaNumber(to)}</span> از{" "}
                <span className="font-medium text-text">{formatFaNumber(meta.total)}</span> سفارش
              </span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className={cn(selectClass, "h-8 text-xs")}
                aria-label="تعداد در هر صفحه"
              >
                {PAGE_SIZES.map((s) => (
                  <option key={s} value={s}>
                    {formatFaNumber(s)} در صفحه
                  </option>
                ))}
              </select>
            </div>
            <Pagination currentPage={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />
          </div>
        ) : null}
      </section>

      {/* ------------------------------- Dialogs ------------------------------ */}
      {statusTarget ? (
        <OrderStatusDialog
          key={`${statusTarget.order.id}-${statusTarget.initial}`}
          orderId={statusTarget.order.id}
          orderNumber={statusTarget.order.orderNumber}
          currentStatus={statusTarget.order.status}
          currentTrackNo={statusTarget.order.trackNo}
          initialStatus={statusTarget.initial}
          open
          onOpenChange={(open) => {
            if (!open) setStatusTarget(null);
          }}
          onSuccess={() => {
            toast.success("وضعیت سفارش بروزرسانی شد");
            refresh();
          }}
        />
      ) : null}

      <Dialog
        open={bulkTarget !== null}
        onOpenChange={(open) => {
          if (!open && !bulkLoading) {
            setBulkTarget(null);
            setBulkNote("");
          }
        }}
      >
        <DialogContent className="max-w-md sm:max-w-md">
          {bulkTarget ? (
            <>
              <DialogHeader className="text-start sm:text-start">
                <DialogTitle>تغییر گروهی وضعیت</DialogTitle>
                <DialogDescription className="leading-6">
                  {formatFaNumber(eligibleFor(bulkTarget))} سفارش از {formatFaNumber(selected.size)} سفارش انتخابی به وضعیت{" "}
                  <strong className="text-text">«{ORDER_STATUS_LABELS[bulkTarget]}»</strong> منتقل می‌شوند.
                  {eligibleFor(bulkTarget) < selected.size ? " سفارش‌هایی که این تغییر برایشان مجاز نیست بدون تغییر می‌مانند." : ""}
                </DialogDescription>
              </DialogHeader>
              <textarea
                value={bulkNote}
                onChange={(e) => setBulkNote(e.target.value)}
                rows={3}
                placeholder="یادداشت برای تاریخچه سفارش‌ها (اختیاری)"
                className="w-full resize-none rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-text placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
              />
              <DialogFooter>
                <Button variant="outline" size="sm" onClick={() => setBulkTarget(null)} disabled={bulkLoading}>
                  انصراف
                </Button>
                <Button
                  size="sm"
                  variant={bulkTarget === "cancelled" ? "destructive" : "default"}
                  onClick={runBulk}
                  disabled={bulkLoading || eligibleFor(bulkTarget) === 0}
                >
                  {bulkLoading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
                  تأیید و اعمال
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Sub components                               */
/* -------------------------------------------------------------------------- */

function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
  color,
  soft,
  active,
  onClick,
  className,
  children,
}: {
  icon: LucideIcon;
  label: string;
  value: string | null;
  sub: string | null;
  color: string;
  soft: string;
  active?: boolean;
  onClick?: () => void;
  className?: string;
  children?: React.ReactNode;
}) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-2">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: soft, color }}>
          <Icon className="size-5" aria-hidden />
        </span>
        {children}
      </div>
      <p className="mt-3 text-xs font-medium text-text-muted">{label}</p>
      {value === null ? (
        <Skeleton className="mt-1.5 h-7 w-20" />
      ) : (
        <p className="mt-0.5 text-xl font-extrabold tracking-tight text-text sm:text-2xl">{value}</p>
      )}
      {sub === null ? (
        <Skeleton className="mt-1.5 h-3 w-28" />
      ) : (
        <p className="mt-1 truncate text-[11px] text-text-muted" title={sub}>
          {sub}
        </p>
      )}
    </>
  );

  const base = cn(
    "relative overflow-hidden rounded-2xl border bg-surface p-4 text-start shadow-[var(--shadow-soft)] transition-all",
    active ? "border-primary ring-2 ring-primary/15" : "border-border",
    className
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} aria-pressed={active} className={cn(base, "hover:-translate-y-0.5 hover:border-primary/40 motion-reduce:hover:translate-y-0")}>
        {content}
      </button>
    );
  }
  return <div className={base}>{content}</div>;
}

function MiniBars({ days }: { days: OrderStats["last7Days"] }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <div className="flex h-10 items-end gap-1" aria-label="تعداد سفارش ۷ روز اخیر" role="img">
      {days.map((d, i) => (
        <span
          key={d.date}
          title={`${formatJalaliDatePersian(d.date)}: ${formatFaNumber(d.count)} سفارش`}
          className={cn("w-1.5 rounded-full", i === days.length - 1 ? "bg-primary" : "bg-gold/60")}
          style={{ height: `${Math.max(12, (d.count / max) * 100)}%` }}
        />
      ))}
    </div>
  );
}

function StatusTab({
  label,
  count,
  active,
  dot,
  onClick,
}: {
  label: string;
  count?: number;
  active: boolean;
  dot?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
        active
          ? "border-primary bg-primary text-primary-foreground shadow-sm"
          : "border-border bg-surface text-text-secondary hover:border-primary/40 hover:text-text"
      )}
    >
      {dot ? <span className="size-2 rounded-full" style={{ backgroundColor: dot }} aria-hidden /> : null}
      {label}
      <span
        className={cn(
          "min-w-5 rounded-full px-1.5 py-px text-center text-[10px] font-bold tabular-nums",
          active ? "bg-white/20 text-primary-foreground" : "bg-surface-secondary text-text-secondary"
        )}
      >
        {count === undefined ? "…" : formatFaNumber(count)}
      </span>
    </button>
  );
}

function SortHeader({ label, active, asc, onClick }: { label: string; active: boolean; asc: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={cn("inline-flex items-center gap-1 hover:text-text", active && "text-text")}>
      {label}
      <ChevronDown
        className={cn("size-3.5 transition-transform", !active && "opacity-30", active && asc && "rotate-180")}
        aria-hidden
      />
    </button>
  );
}

function Avatar({ name }: { name: string | null | undefined }) {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gold-light to-gold text-sm font-bold text-primary">
      {initialOf(name)}
    </span>
  );
}

function ItemStack({ items, count }: { items: OrderRow["firstItems"]; count: number }) {
  const shown = items.slice(0, 3);
  const extra = count - shown.length;
  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center [&>*:not(:first-child)]:-ms-2.5">
        {shown.map((item, i) => (
          <span
            key={`${item.name}-${i}`}
            title={`${item.name} × ${formatFaNumber(item.quantity)}`}
            className="relative flex size-9 items-center justify-center overflow-hidden rounded-lg border-2 border-surface bg-surface-secondary shadow-sm"
            style={{ zIndex: shown.length - i }}
          >
            {item.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.image} alt="" loading="lazy" className="size-full object-cover" />
            ) : (
              <Package className="size-4 text-text-muted" aria-hidden />
            )}
          </span>
        ))}
        {extra > 0 ? (
          <span className="relative flex size-9 items-center justify-center rounded-lg border-2 border-surface bg-surface-secondary text-[10px] font-bold text-text-secondary">
            +{formatFaNumber(extra)}
          </span>
        ) : null}
      </div>
      <span className="hidden whitespace-nowrap text-[11px] text-text-muted lg:inline">{formatFaNumber(count)} قلم</span>
    </div>
  );
}

function RowActions({
  order,
  onView,
  onStatus,
  onPrint,
}: {
  order: OrderRow;
  onView: () => void;
  onStatus: (initial: OrderStatusValue | "") => void;
  onPrint: () => void;
}) {
  const next = allowedTransitions(order.status);
  return (
    <DropdownMenu dir="rtl">
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex size-8 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-surface-secondary hover:text-text data-[state=open]:bg-surface-secondary"
          aria-label={`عملیات سفارش ${order.orderNumber}`}
        >
          <MoreVertical className="size-4" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuItem onSelect={onView}>
          <Eye className="size-4" aria-hidden />
          مشاهده جزئیات
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onPrint}>
          <Printer className="size-4" aria-hidden />
          چاپ فاکتور
        </DropdownMenuItem>
        {next.length > 0 ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-[11px] text-text-muted">تغییر وضعیت به</DropdownMenuLabel>
            {next.map((s) => {
              const m = getStatusMeta(s);
              const Icon = m.icon;
              return (
                <DropdownMenuItem key={s} onSelect={() => onStatus(s)}>
                  <Icon className="size-4" style={{ color: m.color }} aria-hidden />
                  {m.label}
                </DropdownMenuItem>
              );
            })}
          </>
        ) : null}
        <DropdownMenuItem onSelect={() => onStatus("")}>
          <Truck className="size-4" aria-hidden />
          {order.trackNo ? "ویرایش کد رهگیری" : "ثبت کد رهگیری"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => copyText(order.orderNumber, "شماره سفارش")}>
          <Copy className="size-4" aria-hidden />
          کپی شماره سفارش
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => copyText(order.receiverPhone, "شماره تماس")}>
          <Phone className="size-4" aria-hidden />
          کپی شماره تماس
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ListSkeleton() {
  return (
    <div className="divide-y divide-border" aria-busy="true" aria-label="در حال بارگذاری">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-4">
          <Skeleton className="size-4 rounded" />
          <div className="w-28 space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-16" />
          </div>
          <Skeleton className="size-9 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
          <div className="hidden gap-1 md:flex">
            <Skeleton className="size-9 rounded-lg" />
            <Skeleton className="size-9 rounded-lg" />
          </div>
          <Skeleton className="hidden h-5 w-24 md:block" />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

function EmptyState({ filtered, onClear }: { filtered: boolean; onClear: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-surface-secondary text-text-muted">
        <Inbox className="size-7" aria-hidden />
      </span>
      <p className="mt-4 text-base font-bold text-text">
        {filtered ? "سفارشی با این فیلترها پیدا نشد" : "هنوز سفارشی ثبت نشده است"}
      </p>
      <p className="mt-1 max-w-sm text-sm text-text-muted">
        {filtered
          ? "عبارت جستجو یا بازه زمانی را تغییر دهید یا فیلترها را پاک کنید."
          : "به محض ثبت اولین سفارش توسط مشتریان، اینجا نمایش داده می‌شود."}
      </p>
      {filtered ? (
        <Button variant="outline" size="sm" className="mt-4" onClick={onClear}>
          <X className="size-4" aria-hidden />
          پاک کردن فیلترها
        </Button>
      ) : null}
    </div>
  );
}
