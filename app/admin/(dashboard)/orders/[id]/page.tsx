"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Ban,
  Check,
  ClipboardList,
  Copy,
  CreditCard,
  ExternalLink,
  History,
  Loader2,
  Lock,
  MapPin,
  MessageSquareText,
  Package,
  Phone,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  ShoppingBag,
  StickyNote,
  Truck,
  User,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { orderLineOptions } from "@/lib/attributes";
import { formatJalaliDateFull, formatJalaliDatePersian, toPersianDigits } from "@/lib/jalali";
import { ORDER_STATUS_LABELS, allowedTransitions, type OrderStatusValue } from "@/lib/order-status";

/* -------------------------------------------------------------------------- */
/*                                    Types                                   */
/* -------------------------------------------------------------------------- */

interface OrderDetailData {
  id: string;
  orderNumber: string;
  status: string;
  subtotal: string;
  discountTotal: string;
  shippingCost: string;
  couponDiscount: string;
  total: string;
  receiverName: string;
  receiverPhone: string;
  province: string;
  city: string;
  postalCode: string;
  fullAddress: string;
  customerNote: string | null;
  adminNote: string | null;
  trackNo: string | null;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string | null;
  user: {
    id: string;
    name: string;
    mobile: string;
    email: string | null;
    orderCount?: number;
    totalSpent?: string;
  } | null;
  coupon: { id: string; code: string; type: string; value: string } | null;
  items: Array<{
    id: string;
    productId: string;
    productName: string;
    productSlug: string | null;
    productImage: string | null;
    size: string | null;
    color: string | null;
    options?: { name: string; value: string; hex?: string | null }[];
    quantity: number;
    unitPrice: string;
    unitDiscount: string;
    total: string;
  }>;
  statusHistories: Array<{
    id: string;
    status: string;
    note: string | null;
    adminName: string | null;
    createdAt: string | null;
  }>;
  payments: Array<{
    id: string;
    amount: string;
    status: string;
    method: string;
    refId: string | null;
    authority?: string | null;
    cardPan: string | null;
    createdAt: string | null;
  }>;
}

const FLOW: OrderStatusValue[] = ["pending", "processing", "shipped", "delivered"];
const FLOW_LABELS: Record<string, string> = {
  pending: "ثبت سفارش",
  processing: "پردازش",
  shipped: "ارسال",
  delivered: "تحویل",
};

const PAYMENT_STATUS: Record<string, { label: string; pill: string }> = {
  successful: { label: "موفق", pill: "bg-success-light text-success border-success/25" },
  pending: { label: "در انتظار", pill: "bg-warning-light text-warning border-warning/25" },
  failed: { label: "ناموفق", pill: "bg-destructive-light text-destructive border-destructive/25" },
  cancelled: { label: "لغو شده", pill: "bg-surface-secondary text-text-secondary border-border" },
  refunded: { label: "مسترد شده", pill: "bg-info-light text-info border-info/25" },
};

const fieldClass =
  "w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-text placeholder:text-text-muted transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15";

function dateTime(value: string | null | undefined): string {
  if (!value) return "—";
  return `${formatJalaliDateFull(value)} · ${formatTime(value)}`;
}

/* -------------------------------------------------------------------------- */
/*                                    Page                                    */
/* -------------------------------------------------------------------------- */

export default function OrderDetailPage() {
  const params = useParams();
  const orderId = params?.id as string;

  const [data, setData] = useState<OrderDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [statusNote, setStatusNote] = useState("");
  const [pendingStatus, setPendingStatus] = useState<OrderStatusValue | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<OrderStatusValue | null>(null);
  const [confirmReason, setConfirmReason] = useState("");

  const [trackNo, setTrackNo] = useState("");
  const [savingTrack, setSavingTrack] = useState(false);

  const [adminNote, setAdminNote] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  const [mounted, setMounted] = useState(false);
  const [autoPrint, setAutoPrint] = useState(false);

  const applyData = useCallback((d: OrderDetailData) => {
    setData(d);
    setTrackNo(d.trackNo ?? "");
    setAdminNote(d.adminNote ?? "");
  }, []);

  const load = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      try {
        const res = await fetch(`/api/admin/orders/${orderId}`);
        const json = await res.json();
        if (json.success) applyData(json.data);
        else if (!silent) setData(null);
      } catch {
        toast.error("خطا در دریافت اطلاعات سفارش");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [orderId, applyData]
  );

  useEffect(() => {
    if (!orderId) return;
    load(); // eslint-disable-line react-hooks/set-state-in-effect
  }, [orderId, load]);

  useEffect(() => {
    setMounted(true); // eslint-disable-line react-hooks/set-state-in-effect
    if (new URLSearchParams(window.location.search).get("print") === "1") setAutoPrint(true);
  }, []);

  const printedRef = useRef(false);
  useEffect(() => {
    if (!autoPrint || !data || printedRef.current) return;
    const t = window.setTimeout(() => {
      printedRef.current = true;
      window.print();
    }, 400);
    return () => window.clearTimeout(t);
  }, [autoPrint, data]);

  /* -------------------------------- Actions ------------------------------- */
  const updateStatus = async (body: { status?: OrderStatusValue; note?: string; trackNo?: string }) => {
    const res = await fetch(`/api/admin/orders/${orderId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message || "خطا در بروزرسانی");
    await load(true);
  };

  const changeStatus = async (status: OrderStatusValue, note?: string) => {
    setPendingStatus(status);
    try {
      const trackChanged = data && trackNo.trim() !== (data.trackNo ?? "");
      await updateStatus({
        status,
        note: note?.trim() || statusNote.trim() || undefined,
        trackNo: trackChanged ? trackNo.trim() : undefined,
      });
      toast.success(`وضعیت سفارش به «${ORDER_STATUS_LABELS[status]}» تغییر کرد`);
      setStatusNote("");
      setConfirmTarget(null);
      setConfirmReason("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطای شبکه");
    } finally {
      setPendingStatus(null);
    }
  };

  const saveTrack = async () => {
    setSavingTrack(true);
    try {
      await updateStatus({ trackNo: trackNo.trim() });
      toast.success(trackNo.trim() ? "کد رهگیری ثبت شد" : "کد رهگیری حذف شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطای شبکه");
    } finally {
      setSavingTrack(false);
    }
  };

  const saveAdminNote = async () => {
    setSavingNote(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminNote }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setData((d) => (d ? { ...d, adminNote: json.data.adminNote, updatedAt: json.data.updatedAt ?? d.updatedAt } : d));
      setAdminNote(json.data.adminNote ?? "");
      toast.success("یادداشت داخلی ذخیره شد");
    } catch (err) {
      toast.error(err instanceof Error && err.message ? err.message : "خطا در ذخیره یادداشت");
    } finally {
      setSavingNote(false);
    }
  };

  /* -------------------------------- States -------------------------------- */
  if (loading) return <DetailSkeleton />;

  if (!data) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-surface-secondary text-text-muted">
          <Package className="size-8" aria-hidden />
        </span>
        <p className="text-lg font-bold text-text">سفارش مورد نظر یافت نشد</p>
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/orders">
            <ArrowRight className="size-4" aria-hidden />
            بازگشت به لیست سفارشات
          </Link>
        </Button>
      </div>
    );
  }

  const allowed = allowedTransitions(data.status);
  const forward = allowed.filter((s) => s !== "cancelled" && s !== "returned");
  const negative = allowed.filter((s) => s === "cancelled" || s === "returned");
  const totalQty = data.items.reduce((sum, i) => sum + i.quantity, 0);
  const trackDirty = trackNo.trim() !== (data.trackNo ?? "");
  const noteDirty = adminNote.trim() !== (data.adminNote ?? "");
  const fullAddressText = `${data.province}، ${data.city}، ${data.fullAddress} — کد پستی: ${data.postalCode}`;

  return (
    <div className="space-y-6 pb-8">
      {/* -------------------------------- Hero -------------------------------- */}
      <section className="relative overflow-hidden rounded-2xl border border-border bg-surface shadow-[var(--shadow-soft)]">
        <div
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              "radial-gradient(120% 140% at 100% 0%, color-mix(in srgb, var(--gold-light) 55%, transparent) 0%, transparent 55%)",
          }}
          aria-hidden
        />
        <div className="relative flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <Link
              href="/admin/orders"
              aria-label="بازگشت به لیست سفارشات"
              className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-text-secondary transition-colors hover:border-primary hover:text-primary"
            >
              <ArrowRight className="size-5" aria-hidden />
            </Link>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-extrabold text-text sm:text-2xl">
                  سفارش{" "}
                  <span className="font-mono" dir="ltr">
                    #{data.orderNumber}
                  </span>
                </h1>
                <button
                  type="button"
                  onClick={() => copyText(data.orderNumber, "شماره سفارش")}
                  className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-surface-secondary hover:text-text"
                  aria-label="کپی شماره سفارش"
                >
                  <Copy className="size-4" aria-hidden />
                </button>
                <StatusPill status={data.status} size="md" />
                <PaidPill paidAt={data.paidAt} />
              </div>
              <p className="mt-1.5 text-sm text-text-muted">
                ثبت شده در {dateTime(data.createdAt)} · {toPersianDigits(formatRelativeTime(data.createdAt))}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 lg:justify-end">
            <div className="rounded-xl border border-border bg-surface/80 px-4 py-2.5 backdrop-blur">
              <p className="text-[11px] text-text-muted">مبلغ کل · {formatFaNumber(totalQty)} کالا</p>
              <p className="text-lg font-extrabold text-primary">{formatToman(data.total)}</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => load(true)} disabled={refreshing} aria-label="بروزرسانی">
              <RefreshCw className={cn("size-4", refreshing && "animate-spin motion-reduce:animate-none")} aria-hidden />
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="size-4" aria-hidden />
              چاپ فاکتور
            </Button>
          </div>
        </div>

        <div className="relative border-t border-border bg-background/50 px-5 py-5 sm:px-6">
          <ProgressStepper data={data} />
        </div>
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* ---------------------------- Main column --------------------------- */}
        <div className="space-y-6">
          {data.customerNote ? (
            <div className="flex gap-3 rounded-2xl border border-warning/30 bg-warning-light p-4">
              <MessageSquareText className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
              <div>
                <p className="text-sm font-bold text-warning">یادداشت مشتری</p>
                <p className="mt-1 whitespace-pre-line text-sm leading-7 text-text">{data.customerNote}</p>
              </div>
            </div>
          ) : null}

          {/* Items */}
          <Card icon={ShoppingBag} title="اقلام سفارش" subtitle={`${formatFaNumber(data.items.length)} محصول · ${formatFaNumber(totalQty)} عدد`}>
            <ul className="divide-y divide-border">
              {data.items.map((item) => {
                const discount = Number(item.unitDiscount);
                const finalUnit = Number(item.unitPrice) - discount;
                return (
                  <li key={item.id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                    <div className="relative size-20 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-secondary">
                      {item.productImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.productImage} alt={item.productName} loading="lazy" className="size-full object-cover" />
                      ) : (
                        <span className="flex size-full items-center justify-center">
                          <Package className="size-7 text-text-muted" aria-hidden />
                        </span>
                      )}
                      <span className="absolute bottom-1 end-1 rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                        ×{formatFaNumber(item.quantity)}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="line-clamp-2 text-sm font-semibold leading-6 text-text">{item.productName}</p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            {(item.options ?? orderLineOptions(item)).map((option) => (
                              <Chip key={option.name}>
                                {option.hex ? (
                                  <span
                                    className="me-1 inline-block size-2.5 rounded-full align-middle ring-1 ring-black/15"
                                    style={{ backgroundColor: option.hex }}
                                    aria-hidden
                                  />
                                ) : null}
                                {option.name}: {option.value}
                              </Chip>
                            ))}
                            <Link
                              href={`/admin/products/${item.productId}/edit`}
                              className="inline-flex items-center gap-1 text-[11px] text-text-muted hover:text-primary"
                            >
                              ویرایش محصول
                            </Link>
                            {item.productSlug ? (
                              <a
                                href={`/products/${item.productSlug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 text-[11px] text-text-muted hover:text-primary"
                              >
                                <ExternalLink className="size-3" aria-hidden />
                                فروشگاه
                              </a>
                            ) : null}
                          </div>
                        </div>
                        <p className="shrink-0 text-sm font-bold text-text">{formatToman(item.total)}</p>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-muted">
                        <span>
                          قیمت واحد:{" "}
                          {discount > 0 ? (
                            <>
                              <span className="line-through">{formatFaNumber(item.unitPrice)}</span>{" "}
                              <span className="font-medium text-text">{formatToman(finalUnit)}</span>
                            </>
                          ) : (
                            <span className="font-medium text-text">{formatToman(item.unitPrice)}</span>
                          )}
                        </span>
                        {discount > 0 ? (
                          <span className="rounded-full bg-success-light px-2 py-0.5 text-[11px] font-medium text-success">
                            {formatToman(discount)} تخفیف
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="mt-5 rounded-xl border border-border bg-background/60 p-4">
              <dl className="space-y-2.5 text-sm">
                <SummaryRow label="جمع اقلام" value={formatToman(data.subtotal)} />
                {Number(data.discountTotal) > 0 ? (
                  <SummaryRow label="تخفیف محصولات" value={`− ${formatToman(data.discountTotal)}`} tone="success" />
                ) : null}
                {Number(data.couponDiscount) > 0 ? (
                  <SummaryRow
                    label={
                      <>
                        کد تخفیف
                        {data.coupon ? (
                          <span className="ms-1.5 rounded-md bg-success-light px-1.5 py-0.5 font-mono text-[11px] text-success" dir="ltr">
                            {data.coupon.code}
                          </span>
                        ) : null}
                      </>
                    }
                    value={`− ${formatToman(data.couponDiscount)}`}
                    tone="success"
                  />
                ) : null}
                <SummaryRow
                  label="هزینه ارسال"
                  value={Number(data.shippingCost) > 0 ? formatToman(data.shippingCost) : "رایگان"}
                />
                <div className="flex items-center justify-between border-t border-dashed border-border pt-3">
                  <dt className="font-bold text-text">مبلغ نهایی</dt>
                  <dd className="text-lg font-extrabold text-primary">{formatToman(data.total)}</dd>
                </div>
              </dl>
            </div>
          </Card>

          {/* Payments */}
          <Card icon={CreditCard} title="تراکنش‌های پرداخت" subtitle={`${formatFaNumber(data.payments.length)} تراکنش`}>
            {data.payments.length === 0 ? (
              <p className="rounded-xl bg-surface-secondary/60 px-4 py-6 text-center text-sm text-text-muted">
                هنوز پرداختی برای این سفارش ثبت نشده است.
              </p>
            ) : (
              <ul className="space-y-3">
                {data.payments.map((p) => {
                  const info = PAYMENT_STATUS[p.status] ?? { label: p.status, pill: "bg-surface-secondary text-text-secondary border-border" };
                  return (
                    <li key={p.id} className="rounded-xl border border-border p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-base font-bold text-text">{formatToman(p.amount)}</span>
                          <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-medium", info.pill)}>{info.label}</span>
                        </div>
                        <span className="text-xs text-text-muted">{dateTime(p.createdAt)}</span>
                      </div>
                      <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
                        <InfoCell label="درگاه" value={p.method || "—"} />
                        <InfoCell label="کد پیگیری" value={p.refId} mono copyLabel="کد پیگیری" />
                        <InfoCell label="شماره کارت" value={p.cardPan} mono />
                      </dl>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {/* Timeline */}
          <Card icon={History} title="تاریخچه سفارش" subtitle={`${formatFaNumber(data.statusHistories.length + 1)} رویداد`}>
            <ol className="relative">
              {data.statusHistories.map((h) => (
                <TimelineItem
                  key={h.id}
                  status={h.status}
                  title={getStatusMeta(h.status).label}
                  note={h.note}
                  by={h.adminName}
                  at={h.createdAt}
                />
              ))}
              <TimelineItem status="pending" title="سفارش توسط مشتری ثبت شد" at={data.createdAt} last />
            </ol>
          </Card>
        </div>

        {/* ---------------------------- Side column --------------------------- */}
        <aside className="space-y-6 xl:sticky xl:top-20">
          {/* Actions */}
          <Card icon={ClipboardList} title="مدیریت سفارش">
            {allowed.length === 0 ? (
              <div className="flex items-center gap-2.5 rounded-xl bg-surface-secondary/70 px-3.5 py-3 text-xs text-text-secondary">
                <Lock className="size-4 shrink-0" aria-hidden />
                این سفارش در وضعیت نهایی «{getStatusMeta(data.status).label}» است و قابل تغییر نیست.
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs font-medium text-text-muted">اقدام بعدی</p>
                {forward.map((s) => {
                  const m = getStatusMeta(s);
                  const Icon = m.icon;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => changeStatus(s)}
                      disabled={pendingStatus !== null}
                      className="group flex w-full items-center gap-3 rounded-xl bg-primary px-4 py-3 text-start text-primary-foreground shadow-[var(--shadow-soft)] transition-colors hover:bg-primary-hover disabled:opacity-60"
                    >
                      <span className="flex size-9 items-center justify-center rounded-lg bg-white/15">
                        {pendingStatus === s ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Icon className="size-4" aria-hidden />}
                      </span>
                      <span className="flex-1">
                        <span className="block text-sm font-bold">تغییر به «{m.label}»</span>
                        <span className="block text-[11px] opacity-80">{m.hint}</span>
                      </span>
                      <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" aria-hidden />
                    </button>
                  );
                })}
                {forward.includes("shipped") && !trackNo.trim() ? (
                  <p className="flex items-start gap-1.5 text-[11px] leading-5 text-warning">
                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                    پیش از ارسال، کد رهگیری را در بخش پایین وارد کنید تا همراه تغییر وضعیت ثبت شود.
                  </p>
                ) : null}
                <textarea
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  rows={2}
                  placeholder="یادداشت تغییر وضعیت (اختیاری)"
                  className={cn(fieldClass, "resize-none text-xs")}
                />
                {negative.length > 0 ? (
                  <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                    {negative.map((s) => (
                      <Button
                        key={s}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setConfirmTarget(s)}
                        disabled={pendingStatus !== null}
                        className="flex-1 border-destructive/30 text-destructive hover:border-destructive hover:bg-destructive-light"
                      >
                        {s === "cancelled" ? <Ban className="size-4" aria-hidden /> : <RotateCcw className="size-4" aria-hidden />}
                        {s === "cancelled" ? "لغو سفارش" : "ثبت مرجوعی"}
                      </Button>
                    ))}
                  </div>
                ) : null}
              </div>
            )}

            <div className="mt-5 border-t border-border pt-4">
              <label htmlFor="od-track" className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-text">
                <Truck className="size-4 text-text-muted" aria-hidden />
                کد رهگیری مرسوله
              </label>
              <div className="flex gap-2">
                <input
                  id="od-track"
                  value={trackNo}
                  onChange={(e) => setTrackNo(e.target.value)}
                  placeholder="کد رهگیری پست یا پیک"
                  dir="ltr"
                  className={cn(fieldClass, "min-w-0 flex-1 text-left font-mono")}
                />
                {data.trackNo && !trackDirty ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    className="shrink-0 rounded-xl"
                    onClick={() => copyText(data.trackNo!, "کد رهگیری")}
                    aria-label="کپی کد رهگیری"
                  >
                    <Copy className="size-4" aria-hidden />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="icon-sm"
                    className="shrink-0 rounded-xl"
                    onClick={saveTrack}
                    disabled={!trackDirty || savingTrack}
                    aria-label="ذخیره کد رهگیری"
                  >
                    {savingTrack ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {/* Admin note */}
          <Card icon={StickyNote} title="یادداشت داخلی" subtitle="فقط برای مدیران قابل مشاهده است">
            <textarea
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              rows={4}
              maxLength={5000}
              placeholder="مثلاً: مشتری درخواست بسته‌بندی کادویی دارد..."
              className={cn(fieldClass, "resize-y leading-6")}
            />
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[11px] text-text-muted">
                {noteDirty ? "تغییرات ذخیره نشده" : data.adminNote ? "ذخیره شده" : ""}
              </span>
              <Button size="xs" onClick={saveAdminNote} disabled={!noteDirty || savingNote}>
                {savingNote ? <Loader2 className="size-3 animate-spin" aria-hidden /> : <Save className="size-3" aria-hidden />}
                ذخیره یادداشت
              </Button>
            </div>
          </Card>

          {/* Customer */}
          <Card icon={User} title="مشتری">
            <div className="flex items-center gap-3">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gold-light to-gold text-lg font-bold text-primary">
                {initialOf(data.receiverName)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-text">{data.receiverName}</p>
                <p className="text-xs text-text-muted">گیرنده سفارش</p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-border px-3 py-2.5">
              <Phone className="size-4 shrink-0 text-text-muted" aria-hidden />
              <span className="flex-1 font-mono text-sm text-text" dir="ltr">
                {data.receiverPhone}
              </span>
              <a
                href={`tel:${data.receiverPhone}`}
                className="rounded-lg px-2 py-1 text-xs font-medium text-primary hover:bg-surface-secondary"
              >
                تماس
              </a>
              <button
                type="button"
                onClick={() => copyText(data.receiverPhone, "شماره تماس")}
                className="rounded-lg p-1.5 text-text-muted hover:bg-surface-secondary hover:text-text"
                aria-label="کپی شماره تماس"
              >
                <Copy className="size-3.5" aria-hidden />
              </button>
            </div>

            {data.user ? (
              <div className="mt-4 rounded-xl bg-surface-secondary/60 p-3.5">
                <p className="text-[11px] font-medium text-text-muted">حساب کاربری</p>
                <p className="mt-1 text-sm font-semibold text-text">{data.user.name}</p>
                <p className="text-xs text-text-secondary" dir="ltr">
                  {data.user.mobile}
                  {data.user.email ? ` · ${data.user.email}` : ""}
                </p>
                {data.user.orderCount !== undefined ? (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="rounded-lg bg-surface px-3 py-2">
                      <p className="text-[10px] text-text-muted">تعداد سفارش</p>
                      <p className="text-sm font-bold text-text">{formatFaNumber(data.user.orderCount)}</p>
                    </div>
                    <div className="rounded-lg bg-surface px-3 py-2">
                      <p className="text-[10px] text-text-muted">مجموع خرید</p>
                      <p className="truncate text-sm font-bold text-text">{formatToman(data.user.totalSpent ?? 0)}</p>
                    </div>
                  </div>
                ) : null}
                {(data.user.orderCount ?? 0) > 1 ? (
                  <Link
                    href={`/admin/orders?userId=${data.user.id}`}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    مشاهده همه سفارش‌های این مشتری
                    <ArrowLeft className="size-3.5" aria-hidden />
                  </Link>
                ) : null}
              </div>
            ) : null}
          </Card>

          {/* Address */}
          <Card
            icon={MapPin}
            title="آدرس ارسال"
            action={
              <button
                type="button"
                onClick={() => copyText(fullAddressText, "آدرس")}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-text-muted hover:bg-surface-secondary hover:text-text"
              >
                <Copy className="size-3.5" aria-hidden />
                کپی
              </button>
            }
          >
            <div className="flex flex-wrap gap-1.5">
              <Chip>{data.province}</Chip>
              <Chip>{data.city}</Chip>
            </div>
            <p className="mt-3 text-sm leading-7 text-text">{data.fullAddress}</p>
            <div className="mt-3 flex items-center justify-between rounded-xl border border-border px-3 py-2">
              <span className="text-xs text-text-muted">کد پستی</span>
              <button
                type="button"
                onClick={() => copyText(data.postalCode, "کد پستی")}
                className="inline-flex items-center gap-1.5 font-mono text-sm text-text hover:text-primary"
                dir="ltr"
              >
                {data.postalCode}
                <Copy className="size-3 text-text-muted" aria-hidden />
              </button>
            </div>
          </Card>
        </aside>
      </div>

      {/* Confirm cancel / return */}
      <Dialog
        open={confirmTarget !== null}
        onOpenChange={(open) => {
          if (!open && pendingStatus === null) {
            setConfirmTarget(null);
            setConfirmReason("");
          }
        }}
      >
        <DialogContent className="max-w-md sm:max-w-md">
          {confirmTarget ? (
            <>
              <DialogHeader className="text-start sm:text-start">
                <DialogTitle className="flex items-center gap-2">
                  <span className="flex size-9 items-center justify-center rounded-full bg-destructive-light text-destructive">
                    {confirmTarget === "cancelled" ? <Ban className="size-4" aria-hidden /> : <RotateCcw className="size-4" aria-hidden />}
                  </span>
                  {confirmTarget === "cancelled" ? "لغو سفارش" : "ثبت مرجوعی"}
                </DialogTitle>
                <DialogDescription className="leading-6">
                  وضعیت سفارش #{data.orderNumber} به «{ORDER_STATUS_LABELS[confirmTarget]}» تغییر می‌کند. این وضعیت نهایی است و
                  دیگر قابل تغییر نخواهد بود.
                </DialogDescription>
              </DialogHeader>
              <textarea
                value={confirmReason}
                onChange={(e) => setConfirmReason(e.target.value)}
                rows={3}
                placeholder="دلیل (در تاریخچه سفارش ثبت می‌شود)"
                className={cn(fieldClass, "resize-none")}
                autoFocus
              />
              <DialogFooter>
                <Button variant="outline" size="sm" onClick={() => setConfirmTarget(null)} disabled={pendingStatus !== null}>
                  انصراف
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => changeStatus(confirmTarget, confirmReason)}
                  disabled={pendingStatus !== null}
                >
                  {pendingStatus ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
                  تأیید
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {mounted ? createPortal(<PrintInvoice data={data} />, document.body) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Sub components                               */
/* -------------------------------------------------------------------------- */

function Card({
  icon: Icon,
  title,
  subtitle,
  action,
  children,
}: {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-surface shadow-[var(--shadow-soft)]">
      <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-secondary text-primary">
            <Icon className="size-[18px]" aria-hidden />
          </span>
          <div>
            <h2 className="text-sm font-bold text-text">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-[11px] text-text-muted">{subtitle}</p> : null}
          </div>
        </div>
        {action}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border border-border bg-surface-secondary/60 px-2 py-0.5 text-[11px] text-text-secondary">
      {children}
    </span>
  );
}

function SummaryRow({ label, value, tone }: { label: React.ReactNode; value: string; tone?: "success" }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className={cn("flex items-center", tone === "success" ? "text-success" : "text-text-muted")}>{label}</dt>
      <dd className={cn("font-medium", tone === "success" ? "text-success" : "text-text")}>{value}</dd>
    </div>
  );
}

function InfoCell({
  label,
  value,
  mono,
  copyLabel,
}: {
  label: string;
  value: string | null | undefined;
  mono?: boolean;
  copyLabel?: string;
}) {
  return (
    <div className="rounded-lg bg-surface-secondary/50 px-3 py-2">
      <dt className="text-[10px] text-text-muted">{label}</dt>
      <dd className="mt-0.5 flex items-center gap-1">
        <span className={cn("truncate text-text", mono && "font-mono")} dir={mono ? "ltr" : undefined}>
          {value || "—"}
        </span>
        {value && copyLabel ? (
          <button
            type="button"
            onClick={() => copyText(value, copyLabel)}
            className="rounded p-0.5 text-text-muted hover:text-text"
            aria-label={`کپی ${copyLabel}`}
          >
            <Copy className="size-3" aria-hidden />
          </button>
        ) : null}
      </dd>
    </div>
  );
}

function TimelineItem({
  status,
  title,
  note,
  by,
  at,
  last,
}: {
  status: string;
  title: string;
  note?: string | null;
  by?: string | null;
  at: string | null;
  last?: boolean;
}) {
  const meta = getStatusMeta(status);
  const Icon = meta.icon;
  return (
    <li className="relative flex gap-4 pb-6 last:pb-0">
      {!last ? <span className="absolute start-[17px] top-10 bottom-0 w-px bg-border" aria-hidden /> : null}
      <span
        className="relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full ring-4 ring-surface"
        style={{ backgroundColor: meta.soft, color: meta.color }}
      >
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="text-sm font-semibold text-text">{title}</p>
          <span className="text-[11px] text-text-muted">{dateTime(at)}</span>
        </div>
        {by ? <p className="mt-0.5 text-[11px] text-text-muted">توسط {by}</p> : null}
        {note ? (
          <p className="mt-2 whitespace-pre-line rounded-lg bg-surface-secondary/60 px-3 py-2 text-xs leading-6 text-text-secondary">
            {note}
          </p>
        ) : null}
      </div>
    </li>
  );
}

function ProgressStepper({ data }: { data: OrderDetailData }) {
  // Earliest time each status was entered (histories come newest first).
  const enteredAt: Record<string, string | null> = {
    pending: data.createdAt,
    processing: data.paidAt,
    shipped: data.shippedAt,
    delivered: data.deliveredAt,
  };
  for (const h of data.statusHistories) {
    if (h.createdAt && h.status in enteredAt && h.status !== "pending") {
      enteredAt[h.status] = h.createdAt;
    }
  }

  const terminal = data.status === "cancelled" || data.status === "returned";
  const flowIdx = FLOW.indexOf(data.status as OrderStatusValue);
  let reached = flowIdx;
  if (terminal) {
    reached = 0;
    FLOW.forEach((s, i) => {
      if (enteredAt[s]) reached = i;
    });
  }

  return (
    <div>
      <ol className="grid grid-cols-4">
        {FLOW.map((s, i) => {
          const meta = getStatusMeta(s);
          const Icon = meta.icon;
          const done = i < reached || (i === reached && (data.status === "delivered" || terminal));
          const current = i === reached && !terminal && data.status !== "delivered";
          const isReached = i <= reached;
          return (
            <li key={s} className="relative flex flex-col items-center text-center">
              {i > 0 ? (
                <span
                  className={cn(
                    "absolute top-[19px] end-1/2 h-0.5 w-full -translate-y-1/2",
                    isReached ? (terminal ? "bg-text-muted/40" : "bg-primary") : "bg-border"
                  )}
                  aria-hidden
                />
              ) : null}
              <span
                className={cn(
                  "relative z-10 flex size-10 items-center justify-center rounded-full border-2 transition-colors",
                  done && !terminal && "border-primary bg-primary text-primary-foreground",
                  done && terminal && "border-text-muted/40 bg-surface-secondary text-text-muted",
                  current && "border-primary bg-surface text-primary ring-4 ring-primary/15",
                  !isReached && "border-border bg-surface text-text-muted"
                )}
              >
                {done && !current ? <Check className="size-4" aria-hidden /> : <Icon className="size-4" aria-hidden />}
              </span>
              <span className={cn("mt-2 text-xs font-semibold", isReached ? "text-text" : "text-text-muted")}>{FLOW_LABELS[s]}</span>
              <span className="mt-0.5 min-h-4 text-[10px] text-text-muted">
                {isReached && enteredAt[s] ? formatJalaliDatePersian(enteredAt[s]) : current ? "در جریان" : ""}
              </span>
            </li>
          );
        })}
      </ol>
      {terminal ? (
        <div
          className={cn(
            "mt-4 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm",
            data.status === "cancelled"
              ? "border-destructive/25 bg-destructive-light text-destructive"
              : "border-border bg-surface-secondary text-text-secondary"
          )}
        >
          {data.status === "cancelled" ? <Ban className="size-4 shrink-0" aria-hidden /> : <RotateCcw className="size-4 shrink-0" aria-hidden />}
          {data.status === "cancelled"
            ? `این سفارش ${data.cancelledAt ? `در ${dateTime(data.cancelledAt)}` : ""} لغو شده است.`
            : "این سفارش مرجوع شده است."}
        </div>
      ) : null}
    </div>
  );
}

function PrintInvoice({ data }: { data: OrderDetailData }) {
  return (
    <div id="order-print-root" dir="rtl" className="hidden bg-white p-0 text-black print:block">
      <style>{`
        @media print {
          body > *:not(#order-print-root) { display: none !important; }
          #order-print-root { display: block !important; }
          @page { size: A4; margin: 14mm; }
        }
      `}</style>
      <div style={{ fontSize: 12, lineHeight: 1.8 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", borderBottom: "2px solid #000", paddingBottom: 10 }}>
          <div>
            <div style={{ fontSize: 20, fontWeight: 800 }}>فاکتور فروش</div>
            <div>شماره سفارش: <span dir="ltr">#{data.orderNumber}</span></div>
          </div>
          <div style={{ textAlign: "left" }}>
            <div>تاریخ: {formatJalaliDatePersian(data.createdAt)}</div>
            <div>وضعیت: {getStatusMeta(data.status).label}</div>
            <div>پرداخت: {data.paidAt ? "پرداخت شده" : "پرداخت نشده"}</div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, margin: "12px 0" }}>
          <div>
            <div style={{ fontWeight: 700 }}>گیرنده</div>
            <div>{data.receiverName}</div>
            <div dir="ltr" style={{ textAlign: "right" }}>{data.receiverPhone}</div>
          </div>
          <div>
            <div style={{ fontWeight: 700 }}>آدرس</div>
            <div>{data.province}، {data.city}، {data.fullAddress}</div>
            <div>کد پستی: {data.postalCode}</div>
            {data.trackNo ? <div>کد رهگیری: <span dir="ltr">{data.trackNo}</span></div> : null}
          </div>
        </div>

        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {["#", "محصول", "رنگ / سایز", "تعداد", "قیمت واحد", "تخفیف واحد", "جمع"].map((h) => (
                <th key={h} style={{ border: "1px solid #999", padding: "4px 6px", background: "#f1f1f1", textAlign: "right" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.items.map((item, i) => (
              <tr key={item.id}>
                <td style={{ border: "1px solid #999", padding: "4px 6px" }}>{formatFaNumber(i + 1)}</td>
                <td style={{ border: "1px solid #999", padding: "4px 6px" }}>{item.productName}</td>
                <td style={{ border: "1px solid #999", padding: "4px 6px" }}>{[item.color, item.size].filter(Boolean).join(" / ") || "—"}</td>
                <td style={{ border: "1px solid #999", padding: "4px 6px" }}>{formatFaNumber(item.quantity)}</td>
                <td style={{ border: "1px solid #999", padding: "4px 6px" }}>{formatFaNumber(item.unitPrice)}</td>
                <td style={{ border: "1px solid #999", padding: "4px 6px" }}>{formatFaNumber(item.unitDiscount)}</td>
                <td style={{ border: "1px solid #999", padding: "4px 6px" }}>{formatFaNumber(item.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <table style={{ width: 280, marginTop: 12, marginInlineStart: "auto", borderCollapse: "collapse" }}>
          <tbody>
            {[
              ["جمع اقلام", formatToman(data.subtotal)],
              ["تخفیف محصولات", formatToman(data.discountTotal)],
              ["کد تخفیف", formatToman(data.couponDiscount)],
              ["هزینه ارسال", Number(data.shippingCost) > 0 ? formatToman(data.shippingCost) : "رایگان"],
            ].map(([k, v]) => (
              <tr key={k}>
                <td style={{ padding: "2px 6px" }}>{k}</td>
                <td style={{ padding: "2px 6px", textAlign: "left" }}>{v}</td>
              </tr>
            ))}
            <tr style={{ borderTop: "2px solid #000", fontWeight: 800 }}>
              <td style={{ padding: "4px 6px" }}>مبلغ نهایی</td>
              <td style={{ padding: "4px 6px", textAlign: "left" }}>{formatToman(data.total)}</td>
            </tr>
          </tbody>
        </table>

        {data.customerNote ? (
          <div style={{ marginTop: 12, border: "1px dashed #999", padding: 8 }}>یادداشت مشتری: {data.customerNote}</div>
        ) : null}
      </div>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="در حال بارگذاری">
      <div className="rounded-2xl border border-border bg-surface p-6">
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
        </div>
        <div className="mt-6 grid grid-cols-4 gap-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <Skeleton className="size-10 rounded-full" />
              <Skeleton className="h-3 w-14" />
            </div>
          ))}
        </div>
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex gap-4">
              <Skeleton className="size-20 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
        <div className="space-y-4">
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-40 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

