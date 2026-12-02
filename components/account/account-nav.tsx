"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import type { Route } from "next";
import type { LucideIcon } from "lucide-react";
import {
  ArrowLeft,
  ChevronLeft,
  Heart,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/auth-store";
import { useWishlistStore } from "@/stores/wishlist-store";
import { useHydrated } from "@/hooks/use-hydrated";
import { UserAvatar } from "@/components/account/user-avatar";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  exact?: boolean;
  badge?: "wishlist";
};

export const ACCOUNT_NAV: NavItem[] = [
  { href: "/account", label: "داشبورد", hint: "نمای کلی حساب", icon: LayoutDashboard, exact: true },
  { href: "/account/orders", label: "سفارش‌ها", hint: "پیگیری و تاریخچه خرید", icon: Package },
  { href: "/account/wishlist", label: "علاقه‌مندی‌ها", hint: "محصولات ذخیره‌شده", icon: Heart, badge: "wishlist" },
  { href: "/account/addresses", label: "آدرس‌ها", hint: "آدرس‌های ارسال", icon: MapPin },
  { href: "/account/profile", label: "اطلاعات حساب", hint: "پروفایل و امنیت", icon: UserRound },
];

const INK_BG = "linear-gradient(135deg, #2b1405 0%, #1c0e05 55%, #3a1d08 100%)";

/**
 * Account navigation.
 * Desktop: sticky sidebar with a profile card and descriptive links.
 * Mobile: compact profile strip + horizontally scrollable pill tabs.
 */
export function AccountNav() {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const wishlistCount = useWishlistStore((s) => s.productIds.length);
  const activePill = useRef<HTMLAnchorElement>(null);

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href);
  const badgeOf = (item: NavItem) =>
    item.badge === "wishlist" && hydrated ? wishlistCount : 0;

  // Centre the active pill inside the tab row only — scrollIntoView would
  // also scroll the page itself.
  useEffect(() => {
    const pill = activePill.current;
    const row = pill?.parentElement;
    if (!pill || !row) return;
    const p = pill.getBoundingClientRect();
    const r = row.getBoundingClientRect();
    row.scrollBy({ left: p.left + p.width / 2 - (r.left + r.width / 2) });
  }, [pathname]);

  const onLogout = async () => {
    await logout();
    toast.success("از حساب کاربری خارج شدید");
  };

  return (
    <>
      {/* ---------------- Desktop sidebar ---------------- */}
      <aside className="hidden w-72 shrink-0 lg:block">
        <div className="sticky top-28 space-y-4">
          <div
            className="relative isolate overflow-hidden rounded-[1.8rem] p-5 text-white shadow-[0_30px_60px_-35px_rgb(28_14_5/0.9)]"
            style={{ background: INK_BG }}
          >
            <div aria-hidden className="absolute -top-16 -left-10 -z-10 size-44 rounded-full bg-gold/30 blur-3xl" />
            <span
              aria-hidden
              className="absolute -bottom-6 left-3 -z-10 font-serif text-[5.5rem] leading-none text-white/[0.05] italic select-none"
              dir="ltr"
            >
              Zivo
            </span>
            <div className="flex items-center gap-3.5">
              <UserAvatar name={user?.name} size="lg" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-gold-light/80">خوش آمدید</p>
                <p className="truncate text-base font-extrabold text-white">{user?.name}</p>
                <p dir="ltr" className="text-right text-xs tracking-wider text-white/55">
                  {user?.mobile}
                </p>
              </div>
            </div>
            <Link
              href={"/account/profile" as Route}
              className="group mt-5 flex items-center justify-between rounded-2xl bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white ring-1 ring-white/15 backdrop-blur transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
            >
              ویرایش پروفایل
              <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" aria-hidden />
            </Link>
          </div>

          <nav
            aria-label="منوی حساب کاربری"
            className="rounded-[1.6rem] bg-surface p-2 shadow-soft ring-1 ring-border/60"
          >
            <ul className="space-y-1">
              {ACCOUNT_NAV.map((item) => {
                const active = isActive(item);
                const badge = badgeOf(item);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href as Route}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex items-center gap-3 rounded-2xl px-2.5 py-2 transition-all duration-300 focus-visible:ring-2 focus-visible:ring-gold-dark focus-visible:outline-none",
                        active
                          ? "bg-gradient-to-l from-gold-light/55 via-gold-light/20 to-transparent"
                          : "hover:bg-surface-secondary/60",
                      )}
                    >
                      {active ? (
                        <span aria-hidden className="absolute inset-y-3 -right-2 w-1 rounded-full bg-gold-dark" />
                      ) : null}
                      <span
                        className={cn(
                          "grid size-10 shrink-0 place-items-center rounded-xl transition-all duration-300",
                          active
                            ? "bg-primary text-primary-foreground shadow-soft"
                            : "bg-surface-secondary/70 text-text-secondary group-hover:bg-surface group-hover:text-primary group-hover:shadow-soft",
                        )}
                      >
                        <Icon className="size-[18px]" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn("block text-sm font-bold", active ? "text-primary" : "text-text")}>
                          {item.label}
                        </span>
                        <span className="block truncate text-[11px] text-text-muted">{item.hint}</span>
                      </span>
                      {badge > 0 ? (
                        <span className="min-w-5 rounded-full bg-destructive px-1.5 text-center text-[10px] leading-5 font-bold text-white">
                          {formatNumber(badge)}
                        </span>
                      ) : null}
                      <ChevronLeft
                        aria-hidden
                        className={cn(
                          "size-4 text-text-muted transition-all duration-300",
                          active ? "opacity-100" : "translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-100",
                        )}
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mx-3 my-2 h-px bg-border/60" />
            <button
              type="button"
              onClick={onLogout}
              className="group flex w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-sm font-bold text-destructive transition-colors hover:bg-destructive-light focus-visible:ring-2 focus-visible:ring-destructive focus-visible:outline-none"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-destructive-light transition-colors group-hover:bg-surface">
                <LogOut className="size-[18px]" aria-hidden />
              </span>
              خروج از حساب
            </button>
          </nav>
        </div>
      </aside>

      {/* ---------------- Mobile / tablet ---------------- */}
      <div className="lg:hidden">
        <div
          className="relative isolate flex items-center gap-3 overflow-hidden rounded-[1.6rem] p-4 text-white shadow-[0_24px_50px_-30px_rgb(28_14_5/0.9)]"
          style={{ background: INK_BG }}
        >
          <div aria-hidden className="absolute -top-12 -left-8 -z-10 size-36 rounded-full bg-gold/30 blur-3xl" />
          <UserAvatar name={user?.name} size="md" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-extrabold text-white">{user?.name}</p>
            <p dir="ltr" className="text-right text-xs tracking-wider text-white/55">
              {user?.mobile}
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            aria-label="خروج از حساب"
            className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/10 text-white ring-1 ring-white/15 transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
          >
            <LogOut className="size-[18px]" aria-hidden />
          </button>
        </div>

        <nav
          aria-label="منوی حساب کاربری"
          className="scrollbar-hide -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 py-1 sm:-mx-6 sm:px-6"
        >
          {ACCOUNT_NAV.map((item) => {
            const active = isActive(item);
            const badge = badgeOf(item);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                ref={active ? activePill : undefined}
                href={item.href as Route}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-bold whitespace-nowrap ring-1 transition-all duration-300 focus-visible:ring-2 focus-visible:ring-gold-dark focus-visible:outline-none",
                  active
                    ? "bg-primary text-primary-foreground shadow-soft ring-primary"
                    : "bg-surface text-text-secondary ring-border/70 hover:text-primary",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {item.label}
                {badge > 0 ? (
                  <span
                    className={cn(
                      "min-w-5 rounded-full px-1.5 text-center text-[10px] leading-5",
                      active ? "bg-gold text-primary" : "bg-destructive text-white",
                    )}
                  >
                    {formatNumber(badge)}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
}
