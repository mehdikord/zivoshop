"use client";

import { Loader2, MapPin, Pencil, Phone, Star, Trash2, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Address } from "@/types";

/**
 * Saved address card for the account page — explicit actions (edit,
 * make default, delete) instead of «click the card to change default».
 */
export function AddressTile({
  address,
  busy,
  onEdit,
  onMakeDefault,
  onDelete,
}: {
  address: Address;
  busy?: boolean;
  onEdit: () => void;
  onMakeDefault: () => void;
  onDelete: () => void;
}) {
  const isDefault = !!address.isDefault;

  return (
    <article
      data-reveal
      className={cn(
        "group relative flex flex-col rounded-[1.6rem] p-5 ring-1 transition-all duration-500 ease-out-expo hover:-translate-y-0.5 hover:shadow-[0_24px_50px_-30px_rgb(80_41_9/0.45)]",
        isDefault
          ? "bg-gradient-to-br from-gold-light/55 via-surface to-surface ring-gold-dark/40"
          : "bg-surface ring-border/60 hover:ring-gold/50",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={cn(
              "grid size-11 shrink-0 place-items-center rounded-2xl",
              isDefault ? "bg-primary text-gold-light shadow-soft" : "bg-surface-secondary text-text-secondary",
            )}
          >
            <MapPin className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-[15px] font-extrabold text-text">{address.title}</h3>
            <p className="text-xs text-text-muted">
              {address.city}، {address.province}
            </p>
          </div>
        </div>
        {isDefault ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[11px] font-extrabold text-primary">
            <Star className="size-3 fill-current" aria-hidden />
            پیش‌فرض
          </span>
        ) : null}
      </div>

      <p className="mt-4 line-clamp-3 text-sm leading-7 text-text">{address.fullAddress}</p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {address.postalCode ? (
          <span className="rounded-lg bg-surface-secondary/70 px-2 py-1 text-[11px] font-semibold text-text-secondary">
            کدپستی <span dir="ltr">{address.postalCode}</span>
          </span>
        ) : null}
        {address.receiverName ? (
          <span className="inline-flex items-center gap-1 rounded-lg bg-surface-secondary/70 px-2 py-1 text-[11px] font-semibold text-text-secondary">
            <UserRound className="size-3" aria-hidden />
            {address.receiverName}
          </span>
        ) : null}
        {address.receiverPhone ? (
          <span className="inline-flex items-center gap-1 rounded-lg bg-surface-secondary/70 px-2 py-1 text-[11px] font-semibold text-text-secondary">
            <Phone className="size-3" aria-hidden />
            <span dir="ltr">{address.receiverPhone}</span>
          </span>
        ) : null}
      </div>

      <div aria-hidden className="min-h-5 flex-1" />

      <div className="flex flex-wrap items-center gap-2 border-t border-dashed border-border/80 pt-4">
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-surface-secondary/70 px-3 text-xs font-bold text-text transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:ring-2 focus-visible:ring-gold-dark focus-visible:outline-none"
        >
          <Pencil className="size-3.5" aria-hidden />
          ویرایش
        </button>
        {!isDefault ? (
          <button
            type="button"
            onClick={onMakeDefault}
            disabled={busy}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold text-gold-dark ring-1 ring-gold-dark/30 transition-colors hover:bg-gold-light/40 focus-visible:ring-2 focus-visible:ring-gold-dark focus-visible:outline-none disabled:opacity-60"
          >
            {busy ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Star className="size-3.5" aria-hidden />}
            انتخاب به‌عنوان پیش‌فرض
          </button>
        ) : null}
        <button
          type="button"
          onClick={onDelete}
          aria-label={`حذف آدرس ${address.title}`}
          className="ms-auto grid size-9 place-items-center rounded-xl text-text-muted transition-colors hover:bg-destructive-light hover:text-destructive focus-visible:ring-2 focus-visible:ring-destructive focus-visible:outline-none"
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      </div>
    </article>
  );
}
