"use client";

import Link from "next/link";
import type { Route } from "next";
import {
  ChevronDown,
  Heart,
  LogIn,
  LogOut,
  MapPin,
  Package,
  ShoppingBag,
  User,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/use-auth";
import { useCart } from "@/hooks/use-cart";
import { formatNumber, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useWishlistStore } from "@/stores/wishlist-store";

/* ------------------------------------------------------------------ */
/* Shared bits                                                         */
/* ------------------------------------------------------------------ */

export function CountBadge({
  count,
  pulseKey,
  className,
}: {
  count: number;
  pulseKey?: number | null;
  className?: string;
}) {
  if (count <= 0) return null;
  return (
    <span
      key={pulseKey ?? "static"}
      aria-hidden
      className={cn(
        "absolute -end-1 -top-1 flex h-[18px] min-w-[18px] animate-zivo-zoom-in items-center justify-center rounded-full bg-gradient-to-br from-gold to-gold-dark px-1 text-[10px] leading-none font-bold text-white ring-2 ring-surface",
        className
      )}
    >
      {count > 99 ? "+۹۹" : formatNumber(count)}
    </span>
  );
}

const iconButtonClass =
  "relative flex size-11 items-center justify-center rounded-xl text-text-secondary transition-all hover:bg-surface-secondary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95";

function firstName(name: string | undefined) {
  return (name ?? "").trim().split(/\s+/)[0] ?? "";
}

/* ------------------------------------------------------------------ */
/* Account                                                             */
/* ------------------------------------------------------------------ */

/**
 * Logged out → a clear «ورود | ثبت‌نام» button (desktop) / user icon
 * (mobile). Logged in → avatar + greeting with an account dropdown.
 */
export function AccountMenu({ compact = false }: { compact?: boolean }) {
  const { user, isAuthenticated, logout } = useAuth();

  if (!isAuthenticated || !user) {
    if (compact) {
      return (
        <Link href={"/login" as Route} aria-label="ورود یا ثبت‌نام" className={iconButtonClass}>
          <User className="size-[22px]" />
        </Link>
      );
    }
    return (
      <Link
        href={"/login" as Route}
        className="group flex h-11 items-center gap-2 rounded-xl border border-border bg-surface px-3.5 text-[13px] font-semibold text-text transition-all hover:border-gold-dark hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <LogIn className="size-[18px] text-gold-dark transition-transform group-hover:-translate-x-0.5" />
        ورود
        <span className="h-4 w-px bg-border" aria-hidden />
        ثبت‌نام
      </Link>
    );
  }

  const initials = user.name.trim().slice(0, 1) || "؟";

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`حساب کاربری ${user.name}`}
          className={cn(
            "group flex h-11 items-center gap-2 rounded-xl transition-all hover:bg-surface-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-surface-secondary",
            compact ? "w-11 justify-center" : "ps-1.5 pe-2.5"
          )}
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-primary to-[#7e4f20] text-xs font-bold text-gold-light ring-2 ring-gold/30">
            {initials}
          </span>
          {!compact ? (
            <>
              <span className="flex flex-col items-start leading-tight">
                <span className="text-[10px] text-text-muted">سلام،</span>
                <span className="max-w-24 truncate text-[13px] font-bold text-text">
                  {firstName(user.name)}
                </span>
              </span>
              <ChevronDown className="size-3.5 text-text-muted transition-transform group-data-[state=open]:rotate-180" />
            </>
          ) : null}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={10} className="w-64 rounded-2xl p-2">
        <div className="mb-1 flex items-center gap-3 rounded-xl bg-gradient-to-l from-gold-light/50 to-transparent p-3">
          <span className="flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-primary to-[#7e4f20] text-sm font-bold text-gold-light">
            {initials}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold text-text">{user.name}</span>
            <span className="block text-xs text-text-secondary" dir="ltr">
              {user.mobile}
            </span>
          </span>
        </div>
        <DropdownMenuItem asChild className="rounded-lg py-2.5">
          <Link href={"/account" as Route}>
            <UserRound className="size-4" />
            حساب کاربری من
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="rounded-lg py-2.5">
          <Link href={"/account/orders" as Route}>
            <Package className="size-4" />
            سفارش‌های من
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="rounded-lg py-2.5">
          <Link href={"/account/wishlist" as Route}>
            <Heart className="size-4" />
            علاقه‌مندی‌ها
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="rounded-lg py-2.5">
          <Link href={"/account/addresses" as Route}>
            <MapPin className="size-4" />
            آدرس‌ها
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="rounded-lg py-2.5 text-destructive focus:text-destructive"
          onClick={() => {
            logout();
            toast.info("با موفقیت از حساب خارج شدید.");
          }}
        >
          <LogOut className="size-4" />
          خروج از حساب
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ------------------------------------------------------------------ */
/* Wishlist                                                            */
/* ------------------------------------------------------------------ */

export function WishlistButton() {
  const count = useWishlistStore((s) => s.productIds.length);
  return (
    <Link
      href={"/account/wishlist" as Route}
      aria-label={count > 0 ? `علاقه‌مندی‌ها (${formatNumber(count)} مورد)` : "علاقه‌مندی‌ها"}
      className={iconButtonClass}
    >
      <Heart className="size-[22px]" />
      <CountBadge count={count} />
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Cart                                                                */
/* ------------------------------------------------------------------ */

export function CartButton({
  onOpenCart,
  variant = "full",
}: {
  onOpenCart: () => void;
  variant?: "full" | "icon";
}) {
  const { itemCount, subtotal, lastAddedAt } = useCart();
  const label =
    itemCount > 0 ? `سبد خرید (${formatNumber(itemCount)} کالا)` : "سبد خرید (خالی)";

  if (variant === "icon") {
    return (
      <button type="button" onClick={onOpenCart} aria-label={label} className={iconButtonClass}>
        <ShoppingBag className="size-[22px]" />
        <CountBadge count={itemCount} pulseKey={lastAddedAt} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpenCart}
      aria-label={label}
      className="group relative flex h-11 items-center gap-2.5 overflow-hidden rounded-xl bg-primary ps-3 pe-4 text-primary-foreground shadow-[var(--shadow-gold)] transition-all hover:-translate-y-px hover:bg-primary-hover hover:shadow-[0_14px_30px_-12px_rgb(160_111_57/0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:translate-y-0"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 transition-all duration-700 group-hover:left-full group-hover:opacity-100"
      />
      <span className="relative">
        <ShoppingBag className="size-5" />
        <CountBadge count={itemCount} pulseKey={lastAddedAt} className="ring-primary" />
      </span>
      <span className="flex flex-col items-start leading-tight">
        <span className="text-[10px] font-medium opacity-75">سبد خرید</span>
        <span className="text-[12.5px] font-bold">
          {itemCount > 0 ? formatPrice(subtotal) : "خالی است"}
        </span>
      </span>
    </button>
  );
}
