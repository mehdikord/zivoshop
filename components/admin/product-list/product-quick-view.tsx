"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarDays,
  ExternalLink,
  Flame,
  ImageIcon,
  Layers,
  Loader2,
  Palette,
  Pencil,
  Ruler,
  Search,
  Sparkles,
  Star,
  Tag,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  type ProductRow,
  type ProductStatus,
  STATUS_CONFIG,
  discountPercentOf,
  fa,
  formatShortDate,
  formatToman,
} from "./product-list-utils";
import { StockMeter } from "./product-views";

interface ProductDetail {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: string;
  discountPrice: string | null;
  discountPercent: number | null;
  stock: number;
  rating: number;
  reviewCount: number;
  status: ProductStatus;
  isNew: boolean;
  isBestseller: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  sortOrder: number;
  createdAt: string | null;
  categoryName: string;
  brandName: string;
  images: { id: string; path: string; alt: string | null }[];
  attributes: {
    id: string;
    name: string;
    code: string | null;
    values: { id: string; name: string; hex?: string | null; available: boolean }[];
  }[];
}

interface Props {
  /** Row used for instant header rendering while the full product loads. */
  row: ProductRow | null;
  lowStockThreshold: number;
  onOpenChange: (open: boolean) => void;
}

type LoadState =
  | { status: "loading"; id: string }
  | { status: "ready"; id: string; data: ProductDetail }
  | { status: "error"; id: string };

export function ProductQuickView({ row, lowStockThreshold, onOpenChange }: Props) {
  const [state, setState] = useState<LoadState | null>(null);
  const [activeImage, setActiveImage] = useState(0);

  const rowId = row?.id ?? null;

  useEffect(() => {
    if (!rowId) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState({ status: "loading", id: rowId });
    setActiveImage(0);
    fetch(`/api/admin/products/${rowId}`)
      .then((r) => r.json())
      .then((json: { success?: boolean; data?: ProductDetail }) => {
        if (cancelled) return;
        if (json.success && json.data) setState({ status: "ready", id: rowId, data: json.data });
        else setState({ status: "error", id: rowId });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error", id: rowId });
      });
    return () => {
      cancelled = true;
    };
  }, [rowId]);

  const detail = state?.status === "ready" && state.id === rowId ? state.data : null;
  const loading = !detail && state?.status !== "error";
  const status = row ? STATUS_CONFIG[detail?.status ?? row.status] ?? STATUS_CONFIG.draft : null;
  const images = detail?.images ?? [];
  const mainImage = images[activeImage]?.path ?? row?.thumbnail ?? null;
  const priceSource = detail ?? row;
  const percent = priceSource ? discountPercentOf(priceSource) : null;

  return (
    <Sheet open={!!row} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-full gap-0 overflow-y-auto p-0 sm:max-w-xl">
        {row ? (
          <>
            <SheetHeader className="sticky top-0 z-10 border-b border-border bg-surface/95 px-5 py-4 pe-12 backdrop-blur">
              <div className="flex items-center gap-2">
                {status ? (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                      status.pill
                    )}
                  >
                    <span className={cn("size-1.5 rounded-full", status.dot)} aria-hidden />
                    {status.label}
                  </span>
                ) : null}
                <span className="font-mono text-[11px] text-text-muted" dir="ltr">
                  #{row.id}
                </span>
              </div>
              <SheetTitle className="mt-1 text-start text-lg leading-7">{row.name}</SheetTitle>
              <SheetDescription className="text-start text-xs">
                {row.categoryName} · {row.brandName}
              </SheetDescription>
            </SheetHeader>

            <div className="space-y-5 p-5">
              {/* Gallery */}
              <div className="space-y-2">
                <div className="relative aspect-square overflow-hidden rounded-2xl border border-border bg-surface-secondary">
                  {mainImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={mainImage}
                      alt={images[activeImage]?.alt ?? row.name}
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="flex size-full flex-col items-center justify-center gap-2 text-text-muted">
                      <ImageIcon className="size-10" aria-hidden />
                      <span className="text-xs">تصویری ثبت نشده است</span>
                    </div>
                  )}
                  {percent ? (
                    <span className="absolute top-3 start-3 rounded-full bg-destructive px-2.5 py-1 text-xs font-bold text-white shadow">
                      {fa(percent)}٪ تخفیف
                    </span>
                  ) : null}
                </div>
                {images.length > 1 ? (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {images.map((img, i) => (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => setActiveImage(i)}
                        aria-label={`تصویر ${fa(i + 1)}`}
                        aria-pressed={i === activeImage}
                        className={cn(
                          "size-16 shrink-0 overflow-hidden rounded-lg border-2 transition-colors",
                          i === activeImage ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"
                        )}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={img.path} alt={img.alt ?? ""} className="size-full object-cover" />
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              {/* Price + stock */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border bg-background p-3.5">
                  <p className="mb-1 text-[11px] text-text-muted">قیمت فروش</p>
                  {percent && priceSource?.discountPrice ? (
                    <>
                      <p className="text-base font-bold text-text">{formatToman(priceSource.discountPrice)}</p>
                      <p className="text-xs text-text-muted line-through">{formatToman(priceSource.price)}</p>
                    </>
                  ) : (
                    <p className="text-base font-bold text-text">{formatToman(priceSource?.price)}</p>
                  )}
                </div>
                <div className="rounded-xl border border-border bg-background p-3.5">
                  <p className="mb-1 text-[11px] text-text-muted">موجودی انبار</p>
                  <StockMeter stock={detail?.stock ?? row.stock} threshold={lowStockThreshold} />
                </div>
              </div>

              {/* Quick facts */}
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-border p-4 text-sm">
                <Fact icon={Tag} label="دسته‌بندی" value={row.categoryName} />
                <Fact icon={Layers} label="برند" value={row.brandName} />
                <Fact
                  icon={Star}
                  label="امتیاز"
                  value={
                    row.reviewCount
                      ? `${fa(Number(row.rating.toFixed(1)))} از ۵ (${fa(row.reviewCount)} نظر)`
                      : "بدون نظر"
                  }
                />
                <Fact icon={CalendarDays} label="تاریخ ثبت" value={formatShortDate(row.createdAt)} />
              </dl>

              {row.isNew || row.isBestseller ? (
                <div className="flex flex-wrap gap-2">
                  {row.isNew ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-info-light px-2.5 py-1 text-xs font-medium text-info">
                      <Sparkles className="size-3.5" aria-hidden />
                      محصول جدید
                    </span>
                  ) : null}
                  {row.isBestseller ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-warning-light px-2.5 py-1 text-xs font-medium text-warning">
                      <Flame className="size-3.5" aria-hidden />
                      پرفروش
                    </span>
                  ) : null}
                </div>
              ) : null}

              {loading ? (
                <div className="flex items-center justify-center gap-2 py-6 text-sm text-text-muted">
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                  در حال دریافت جزئیات...
                </div>
              ) : state?.status === "error" ? (
                <div className="flex items-center gap-2 rounded-xl bg-destructive-light p-3 text-sm text-destructive">
                  <AlertCircle className="size-4" aria-hidden />
                  دریافت جزئیات محصول ناموفق بود.
                </div>
              ) : detail ? (
                <>
                  {(detail.attributes ?? []).map((attribute) => (
                    <Section
                      key={attribute.id}
                      icon={attribute.code === "color" ? Palette : Ruler}
                      title={`${attribute.name} (${fa(attribute.values.length)})`}
                    >
                      <div className="flex flex-wrap gap-1.5">
                        {attribute.values.map((v) =>
                          attribute.code === "color" ? (
                            <span
                              key={v.id}
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs text-text-secondary",
                                !v.available && "line-through opacity-60",
                              )}
                            >
                              <span
                                className="size-3 rounded-full border border-black/10"
                                style={{ backgroundColor: v.hex ?? undefined }}
                                aria-hidden
                              />
                              {v.name}
                            </span>
                          ) : (
                            <span
                              key={v.id}
                              className={cn(
                                "min-w-10 rounded-lg border border-border px-2.5 py-1 text-center text-xs font-semibold text-text-secondary",
                                !v.available && "line-through opacity-60",
                              )}
                            >
                              {v.name}
                            </span>
                          ),
                        )}
                      </div>
                    </Section>
                  ))}

                  {detail.description ? (
                    <Section icon={Layers} title="توضیحات">
                      <p className="line-clamp-6 whitespace-pre-line text-sm leading-7 text-text-secondary">
                        {detail.description}
                      </p>
                    </Section>
                  ) : null}

                  <Section icon={Search} title="پیش‌نمایش سئو">
                    <div className="rounded-xl border border-border bg-background p-3.5">
                      <p className="truncate text-xs text-success" dir="ltr">
                        zivo.shop › products › {detail.slug}
                      </p>
                      <p className="mt-1 line-clamp-1 text-sm font-medium text-info">
                        {detail.seoTitle || detail.name}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-text-secondary">
                        {detail.seoDescription || detail.description.slice(0, 160) || "توضیحات متا ثبت نشده است."}
                      </p>
                    </div>
                    {!detail.seoTitle || !detail.seoDescription ? (
                      <p className="mt-2 flex items-center gap-1 text-[11px] text-warning">
                        <AlertCircle className="size-3.5" aria-hidden />
                        {!detail.seoTitle && !detail.seoDescription
                          ? "عنوان و توضیحات سئو تکمیل نشده است."
                          : !detail.seoTitle
                            ? "عنوان سئو تکمیل نشده است."
                            : "توضیحات متا تکمیل نشده است."}
                      </p>
                    ) : null}
                  </Section>
                </>
              ) : null}
            </div>

            <div className="sticky bottom-0 mt-auto flex items-center gap-2 border-t border-border bg-surface/95 p-4 backdrop-blur">
              <Link
                href={`/admin/products/${row.id}/edit`}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
              >
                <Pencil className="size-4" aria-hidden />
                ویرایش محصول
              </Link>
              <a
                href={`/products/${row.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-text-secondary transition-colors hover:border-primary hover:text-primary"
              >
                <ExternalLink className="size-4" aria-hidden />
                فروشگاه
              </a>
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function Fact({ icon: Icon, label, value }: { icon: typeof Tag; label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1 text-[11px] text-text-muted">
        <Icon className="size-3.5" aria-hidden />
        {label}
      </dt>
      <dd className="mt-0.5 truncate font-medium text-text">{value}</dd>
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof Tag;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-text">
        <Icon className="size-3.5 text-primary" aria-hidden />
        {title}
      </h3>
      {children}
    </section>
  );
}
