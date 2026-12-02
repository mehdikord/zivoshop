"use client";

import Link from "next/link";
import {
  Archive,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Eye,
  FilePen,
  Flame,
  ImageIcon,
  MoreVertical,
  Package,
  Pencil,
  Sparkles,
  Star,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  type BulkPayload,
  type ProductRow,
  type ProductStatus,
  STATUS_CONFIG,
  STOCK_STYLES,
  discountPercentOf,
  fa,
  formatShortDate,
  formatToman,
  stockLevel,
} from "./product-list-utils";

export type RowAction =
  | { type: "quick-view" }
  | { type: "delete" }
  | { type: "bulk"; payload: BulkPayload };

export interface ProductViewProps {
  rows: ProductRow[];
  selected: Set<string>;
  busyIds: Set<string>;
  lowStockThreshold: number;
  onToggle: (id: string) => void;
  onToggleAll: () => void;
  onAction: (row: ProductRow, action: RowAction) => void;
}

/* -------------------------------------------------------------------------- */
/*                                Small pieces                                */
/* -------------------------------------------------------------------------- */

function Thumb({ row, className }: { row: ProductRow; className?: string }) {
  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-xl border border-border bg-surface-secondary",
        className
      )}
    >
      {row.thumbnail ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={row.thumbnail} alt={row.name} loading="lazy" className="size-full object-cover" />
      ) : (
        <div className="flex size-full items-center justify-center text-text-muted">
          <ImageIcon className="size-5" aria-hidden />
        </div>
      )}
    </div>
  );
}

function Flags({ row }: { row: ProductRow }) {
  if (!row.isNew && !row.isBestseller) return null;
  return (
    <span className="inline-flex items-center gap-1">
      {row.isNew ? (
        <span className="inline-flex items-center gap-0.5 rounded-full bg-info-light px-1.5 py-0.5 text-[10px] font-semibold text-info">
          <Sparkles className="size-2.5" aria-hidden />
          جدید
        </span>
      ) : null}
      {row.isBestseller ? (
        <span className="inline-flex items-center gap-0.5 rounded-full bg-warning-light px-1.5 py-0.5 text-[10px] font-semibold text-warning">
          <Flame className="size-2.5" aria-hidden />
          پرفروش
        </span>
      ) : null}
    </span>
  );
}

export function PriceBlock({ row, compact = false }: { row: ProductRow; compact?: boolean }) {
  const percent = discountPercentOf(row);
  if (percent && row.discountPrice) {
    return (
      <div className="flex flex-col items-start gap-0.5">
        <div className="flex items-center gap-1.5">
          <span className={cn("font-bold text-text", compact ? "text-sm" : "text-sm")}>
            {formatToman(row.discountPrice)}
          </span>
          <span className="rounded-md bg-destructive px-1.5 py-0.5 text-[10px] font-bold text-white">
            {fa(percent)}٪
          </span>
        </div>
        <span className="text-[11px] text-text-muted line-through">{formatToman(row.price)}</span>
      </div>
    );
  }
  return <span className="text-sm font-bold text-text">{formatToman(row.price)}</span>;
}

export function StockMeter({ stock, threshold }: { stock: number; threshold: number }) {
  const level = stockLevel(stock, threshold);
  const style = STOCK_STYLES[level];
  // Scale the bar against 4× the low-stock threshold so "healthy" stock reads as full.
  const width = level === "out" ? 100 : Math.min(100, Math.max(8, (stock / (threshold * 4)) * 100));
  return (
    <div className="flex min-w-24 flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold tabular-nums text-text">{fa(stock)}</span>
        <span className={cn("rounded-full px-1.5 py-0.5 text-[10px] font-medium", style.pill)}>
          {style.label}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-surface-secondary" aria-hidden>
        <div
          className={cn("h-full rounded-full", style.bar, level === "out" && "opacity-25")}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

function StatusMenu({
  row,
  disabled,
  onAction,
}: {
  row: ProductRow;
  disabled?: boolean;
  onAction: ProductViewProps["onAction"];
}) {
  const current = STATUS_CONFIG[row.status] ?? STATUS_CONFIG.draft;
  return (
    <DropdownMenu dir="rtl">
      <DropdownMenuTrigger asChild disabled={disabled}>
        <button
          type="button"
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-opacity hover:opacity-80 disabled:opacity-50",
            current.pill
          )}
          aria-label={`وضعیت: ${current.label} — تغییر وضعیت`}
        >
          <span className={cn("size-1.5 rounded-full", current.dot)} aria-hidden />
          {current.label}
          <ChevronDown className="size-3 opacity-60" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-40">
        <DropdownMenuLabel className="text-xs text-text-muted">تغییر وضعیت</DropdownMenuLabel>
        {(Object.keys(STATUS_CONFIG) as ProductStatus[]).map((status) => (
          <DropdownMenuItem
            key={status}
            disabled={status === row.status}
            onSelect={() => onAction(row, { type: "bulk", payload: { action: "status", status } })}
          >
            <span className={cn("size-2 rounded-full", STATUS_CONFIG[status].dot)} aria-hidden />
            {STATUS_CONFIG[status].label}
            {status === row.status ? <Check className="ms-auto size-4" aria-hidden /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function RowActionsMenu({
  row,
  disabled,
  onAction,
  triggerClassName,
}: {
  row: ProductRow;
  disabled?: boolean;
  onAction: ProductViewProps["onAction"];
  triggerClassName?: string;
}) {
  return (
    <DropdownMenu dir="rtl">
      <DropdownMenuTrigger asChild disabled={disabled}>
        <button
          type="button"
          aria-label={`عملیات بیشتر برای ${row.name}`}
          className={cn(
            "flex size-8 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-surface-secondary hover:text-text disabled:opacity-50",
            triggerClassName
          )}
        >
          <MoreVertical className="size-4" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuItem onSelect={() => onAction(row, { type: "quick-view" })}>
          <Eye className="size-4" aria-hidden />
          مشاهده سریع
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={`/admin/products/${row.id}/edit`}>
            <Pencil className="size-4" aria-hidden />
            ویرایش محصول
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href={`/products/${row.slug}`} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="size-4" aria-hidden />
            مشاهده در فروشگاه
          </a>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() =>
            onAction(row, { type: "bulk", payload: { action: "flag", flag: "isNew", value: !row.isNew } })
          }
        >
          <Sparkles className="size-4" aria-hidden />
          {row.isNew ? "حذف برچسب «جدید»" : "افزودن برچسب «جدید»"}
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() =>
            onAction(row, {
              type: "bulk",
              payload: { action: "flag", flag: "isBestseller", value: !row.isBestseller },
            })
          }
        >
          <Flame className="size-4" aria-hidden />
          {row.isBestseller ? "حذف از پرفروش‌ها" : "افزودن به پرفروش‌ها"}
        </DropdownMenuItem>
        {row.status !== "archived" ? (
          <DropdownMenuItem
            onSelect={() => onAction(row, { type: "bulk", payload: { action: "status", status: "archived" } })}
          >
            <Archive className="size-4" aria-hidden />
            بایگانی
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem
            onSelect={() => onAction(row, { type: "bulk", payload: { action: "status", status: "draft" } })}
          >
            <FilePen className="size-4" aria-hidden />
            بازگردانی به پیش‌نویس
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={() => onAction(row, { type: "bulk", payload: { action: "duplicate" } })}>
          <Copy className="size-4" aria-hidden />
          ایجاد کپی (پیش‌نویس)
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => onAction(row, { type: "delete" })}>
          <Trash2 className="size-4" aria-hidden />
          حذف محصول
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function RatingCell({ row }: { row: ProductRow }) {
  if (!row.reviewCount) {
    return <span className="text-xs text-text-muted">بدون نظر</span>;
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs text-text-secondary">
      <Star className="size-3.5 fill-gold text-gold" aria-hidden />
      <span className="font-semibold text-text">{fa(Number(row.rating.toFixed(1)))}</span>
      <span className="text-text-muted">({fa(row.reviewCount)})</span>
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 Table view                                 */
/* -------------------------------------------------------------------------- */

export function ProductTableView({
  rows,
  selected,
  busyIds,
  lowStockThreshold,
  onToggle,
  onToggleAll,
  onAction,
}: ProductViewProps) {
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const someSelected = !allSelected && rows.some((r) => selected.has(r.id));

  return (
    <>
      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-2xl border border-border bg-surface shadow-[var(--shadow-soft)] md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-secondary/50 text-xs text-text-secondary">
                <th className="w-10 px-4 py-3">
                  <Checkbox
                    checked={allSelected ? true : someSelected ? "indeterminate" : false}
                    onCheckedChange={onToggleAll}
                    aria-label="انتخاب همه محصولات این صفحه"
                  />
                </th>
                <th className="px-3 py-3 text-start font-medium">محصول</th>
                <th className="hidden px-3 py-3 text-start font-medium xl:table-cell">دسته / برند</th>
                <th className="px-3 py-3 text-start font-medium">قیمت</th>
                <th className="px-3 py-3 text-start font-medium">موجودی</th>
                <th className="px-3 py-3 text-start font-medium">وضعیت</th>
                <th className="hidden px-3 py-3 text-start font-medium lg:table-cell">امتیاز</th>
                <th className="hidden px-3 py-3 text-start font-medium 2xl:table-cell">تاریخ ثبت</th>
                <th className="w-24 px-3 py-3 text-end font-medium">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => {
                const isSelected = selected.has(row.id);
                const busy = busyIds.has(row.id);
                return (
                  <tr
                    key={row.id}
                    className={cn(
                      "group transition-colors",
                      isSelected ? "bg-gold-light/25" : "hover:bg-surface-secondary/40",
                      busy && "pointer-events-none opacity-60"
                    )}
                  >
                    <td className="px-4 py-3">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => onToggle(row.id)}
                        aria-label={`انتخاب ${row.name}`}
                      />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onAction(row, { type: "quick-view" })}
                          className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          aria-label={`مشاهده سریع ${row.name}`}
                        >
                          <Thumb row={row} className="size-14" />
                        </button>
                        <div className="min-w-0 max-w-72">
                          <Link
                            href={`/admin/products/${row.id}/edit`}
                            className="line-clamp-1 font-semibold text-text transition-colors hover:text-primary"
                            title={row.name}
                          >
                            {row.name}
                          </Link>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[11px] text-text-muted" dir="ltr">
                              #{row.id}
                            </span>
                            <Flags row={row} />
                            <span className="text-[11px] text-text-muted xl:hidden">
                              {row.categoryName}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="hidden px-3 py-3 xl:table-cell">
                      <div className="text-sm text-text">{row.categoryName}</div>
                      <div className="text-xs text-text-muted">{row.brandName}</div>
                    </td>
                    <td className="px-3 py-3">
                      <PriceBlock row={row} />
                    </td>
                    <td className="px-3 py-3">
                      <StockMeter stock={row.stock} threshold={lowStockThreshold} />
                    </td>
                    <td className="px-3 py-3">
                      <StatusMenu row={row} disabled={busy} onAction={onAction} />
                    </td>
                    <td className="hidden px-3 py-3 lg:table-cell">
                      <RatingCell row={row} />
                    </td>
                    <td className="hidden px-3 py-3 text-xs text-text-secondary 2xl:table-cell">
                      {formatShortDate(row.createdAt)}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-end gap-0.5">
                        <Link
                          href={`/admin/products/${row.id}/edit`}
                          aria-label={`ویرایش ${row.name}`}
                          title="ویرایش"
                          className="flex size-8 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-surface-secondary hover:text-primary"
                        >
                          <Pencil className="size-4" aria-hidden />
                        </Link>
                        <RowActionsMenu row={row} disabled={busy} onAction={onAction} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile list */}
      <ul className="space-y-3 md:hidden">
        {rows.map((row) => {
          const isSelected = selected.has(row.id);
          const busy = busyIds.has(row.id);
          return (
            <li
              key={row.id}
              className={cn(
                "rounded-2xl border bg-surface p-3 shadow-[var(--shadow-soft)] transition-colors",
                isSelected ? "border-primary/50 bg-gold-light/20" : "border-border",
                busy && "pointer-events-none opacity-60"
              )}
            >
              <div className="flex gap-3">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => onAction(row, { type: "quick-view" })}
                    aria-label={`مشاهده سریع ${row.name}`}
                  >
                    <Thumb row={row} className="size-20" />
                  </button>
                  <div className="absolute -top-1.5 -start-1.5 rounded-md bg-surface p-0.5 shadow">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => onToggle(row.id)}
                      aria-label={`انتخاب ${row.name}`}
                    />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/admin/products/${row.id}/edit`}
                      className="line-clamp-2 text-sm font-semibold leading-6 text-text"
                    >
                      {row.name}
                    </Link>
                    <RowActionsMenu row={row} disabled={busy} onAction={onAction} triggerClassName="-me-1 -mt-1" />
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-text-muted">
                    {row.categoryName} · {row.brandName}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <PriceBlock row={row} compact />
                  </div>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
                <StatusMenu row={row} disabled={busy} onAction={onAction} />
                <div className="flex items-center gap-2">
                  <Flags row={row} />
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-medium",
                      STOCK_STYLES[stockLevel(row.stock, lowStockThreshold)].pill
                    )}
                  >
                    موجودی: {fa(row.stock)}
                  </span>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Grid view                                 */
/* -------------------------------------------------------------------------- */

export function ProductGridView({
  rows,
  selected,
  busyIds,
  lowStockThreshold,
  onToggle,
  onAction,
}: ProductViewProps) {
  return (
    <ul className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      {rows.map((row) => {
        const isSelected = selected.has(row.id);
        const busy = busyIds.has(row.id);
        const percent = discountPercentOf(row);
        const status = STATUS_CONFIG[row.status] ?? STATUS_CONFIG.draft;
        return (
          <li
            key={row.id}
            className={cn(
              "group relative flex flex-col overflow-hidden rounded-2xl border bg-surface shadow-[var(--shadow-soft)] transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-soft-lg)] motion-reduce:transition-none motion-reduce:hover:translate-y-0",
              isSelected ? "border-primary ring-2 ring-primary/20" : "border-border",
              busy && "pointer-events-none opacity-60"
            )}
          >
            <div className="relative aspect-[4/5] overflow-hidden bg-surface-secondary">
              {row.thumbnail ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={row.thumbnail}
                  alt={row.name}
                  loading="lazy"
                  className="size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
              ) : (
                <div className="flex size-full flex-col items-center justify-center gap-2 text-text-muted">
                  <Package className="size-10" aria-hidden />
                  <span className="text-xs">بدون تصویر</span>
                </div>
              )}

              {/* Top overlays */}
              <div className="absolute inset-x-0 top-0 flex items-start justify-between p-2.5">
                <div className="rounded-md bg-surface/90 p-1 shadow backdrop-blur">
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={() => onToggle(row.id)}
                    aria-label={`انتخاب ${row.name}`}
                  />
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold backdrop-blur",
                      status.pill
                    )}
                  >
                    <span className={cn("size-1.5 rounded-full", status.dot)} aria-hidden />
                    {status.label}
                  </span>
                  {percent ? (
                    <span className="rounded-full bg-destructive px-2 py-0.5 text-[10px] font-bold text-white shadow">
                      {fa(percent)}٪ تخفیف
                    </span>
                  ) : null}
                </div>
              </div>

              {/* Hover actions */}
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-gradient-to-t from-black/60 via-black/20 to-transparent p-3 pt-10 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                <button
                  type="button"
                  onClick={() => onAction(row, { type: "quick-view" })}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-medium text-neutral-800 shadow transition-colors hover:bg-white"
                >
                  <Eye className="size-3.5" aria-hidden />
                  مشاهده
                </button>
                <Link
                  href={`/admin/products/${row.id}/edit`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground shadow transition-colors hover:bg-primary-hover"
                >
                  <Pencil className="size-3.5" aria-hidden />
                  ویرایش
                </Link>
              </div>

              {row.imageCount && row.imageCount > 1 ? (
                <span className="absolute bottom-2.5 start-2.5 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[10px] text-white sm:group-hover:opacity-0">
                  <ImageIcon className="size-3" aria-hidden />
                  {fa(row.imageCount)}
                </span>
              ) : null}
            </div>

            <div className="flex flex-1 flex-col gap-2 p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    href={`/admin/products/${row.id}/edit`}
                    className="line-clamp-2 text-sm font-semibold leading-6 text-text transition-colors hover:text-primary"
                    title={row.name}
                  >
                    {row.name}
                  </Link>
                  <p className="mt-0.5 truncate text-[11px] text-text-muted">
                    {row.categoryName} · {row.brandName}
                  </p>
                </div>
                <RowActionsMenu row={row} disabled={busy} onAction={onAction} triggerClassName="-me-1.5 shrink-0" />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Flags row={row} />
                <RatingCell row={row} />
              </div>
              <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-border pt-3">
                <PriceBlock row={row} />
                <StockMeter stock={row.stock} threshold={lowStockThreshold} />
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
