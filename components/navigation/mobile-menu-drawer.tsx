"use client";

import Image from "next/image";
import Link from "next/link";
import type { Route } from "next";
import {
  ArrowLeft,
  ChevronLeft,
  Flame,
  Headset,
  LogIn,
  LogOut,
  Package,
  Percent,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";

import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Logo } from "@/components/layout/logo";
import { useNavigation } from "@/components/layout/navigation-provider";
import { useAuth } from "@/hooks/use-auth";
import { catalogHref } from "@/lib/navigation-defs";
import { cn, toEnglishDigits } from "@/lib/utils";

type MobileMenuDrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const QUICK_LINKS = [
  { label: "جدیدترین‌ها", href: catalogHref.newest, icon: Sparkles, tone: "default" },
  { label: "پرفروش‌ها", href: catalogHref.bestsellers, icon: Flame, tone: "default" },
  { label: "فروش ویژه", href: catalogHref.sale, icon: Percent, tone: "gold" },
  { label: "پیگیری سفارش", href: "/account/orders", icon: Package, tone: "default" },
] as const;

export function MobileMenuDrawer({ open, onOpenChange }: MobileMenuDrawerProps) {
  const { user, isAuthenticated, logout } = useAuth();
  const { categories, brands, supportPhone } = useNavigation();
  const close = () => onOpenChange(false);
  const phoneDigits = toEnglishDigits(supportPhone).replace(/[^\d+]/g, "");

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-[88%] max-w-[360px] gap-0 overflow-y-auto overscroll-contain border-s-0 bg-background p-0"
      >
        <SheetHeader className="sticky top-0 z-10 flex-row items-center justify-between border-b border-border bg-surface/95 px-4 py-3 backdrop-blur">
          <SheetTitle className="sr-only">منوی فروشگاه</SheetTitle>
          <SheetDescription className="sr-only">
            دسته‌بندی‌ها، برندها و دسترسی سریع به حساب کاربری
          </SheetDescription>
          <Logo size="sm" />
          <SheetClose
            aria-label="بستن منو"
            className="flex size-10 items-center justify-center rounded-xl text-text-secondary transition-colors hover:bg-surface-secondary hover:text-text"
          >
            <X className="size-5" />
          </SheetClose>
        </SheetHeader>

        {/* Account card */}
        <div className="p-4">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#2a1406] via-primary to-[#6b3a12] p-4 text-[#f4e8da] shadow-soft-lg">
            <span aria-hidden className="absolute -top-10 -left-10 size-32 rounded-full bg-gold/25 blur-2xl" />
            {isAuthenticated && user ? (
              <div className="relative flex items-center gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gold/20 text-base font-bold text-gold-light ring-2 ring-gold/40">
                  {user.name.trim().slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#f4e8da]">{user.name}</p>
                  <p className="text-xs text-[#cbb9a4]" dir="ltr">
                    {user.mobile}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    close();
                  }}
                  aria-label="خروج از حساب"
                  className="flex size-9 items-center justify-center rounded-xl bg-white/10 text-[#f4e8da] transition-colors hover:bg-white/20"
                >
                  <LogOut className="size-4" />
                </button>
              </div>
            ) : (
              <div className="relative">
                <p className="text-sm font-bold text-[#f4e8da]">به زیوو خوش آمدید</p>
                <p className="mt-1 text-xs leading-5 text-[#cbb9a4]">
                  برای ثبت سفارش و پیگیری آن وارد حساب خود شوید.
                </p>
              </div>
            )}
            <div className="relative mt-4 flex gap-2">
              {isAuthenticated ? (
                <Link
                  href={"/account" as Route}
                  onClick={close}
                  className="flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-gold text-[13px] font-bold text-[#2a1406] transition-colors hover:bg-gold-light"
                >
                  <UserRound className="size-4" />
                  حساب کاربری من
                </Link>
              ) : (
                <>
                  <Link
                    href={"/login" as Route}
                    onClick={close}
                    className="flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-gold text-[13px] font-bold text-[#2a1406] transition-colors hover:bg-gold-light"
                  >
                    <LogIn className="size-4" />
                    ورود
                  </Link>
                  <Link
                    href={"/register" as Route}
                    onClick={close}
                    className="flex h-10 flex-1 items-center justify-center rounded-xl border border-white/20 text-[13px] font-bold transition-colors hover:bg-white/10"
                  >
                    ثبت‌نام
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Quick links */}
        <div className="grid grid-cols-2 gap-2 px-4">
          {QUICK_LINKS.map(({ label, href, icon: Icon, tone }) => (
            <Link
              key={label}
              href={href as Route}
              onClick={close}
              className={cn(
                "flex items-center gap-2.5 rounded-2xl border p-3 text-[13px] font-semibold transition-colors",
                tone === "gold"
                  ? "border-gold/50 bg-gradient-to-l from-gold-light/60 to-gold-light/20 text-primary"
                  : "border-border bg-surface text-text hover:border-gold-dark"
              )}
            >
              <span
                className={cn(
                  "flex size-8 items-center justify-center rounded-xl",
                  tone === "gold" ? "bg-gold text-[#2a1406]" : "bg-surface-secondary text-gold-dark"
                )}
              >
                <Icon className="size-4" />
              </span>
              {label}
            </Link>
          ))}
        </div>

        {/* Categories */}
        {categories.length > 0 ? (
          <div className="px-4 pt-6">
            <p className="mb-2 px-1 text-[11px] font-bold tracking-wide text-text-muted">دسته‌بندی‌ها</p>
            <Accordion type="single" collapsible className="overflow-hidden rounded-2xl border border-border bg-surface">
              {categories.map((category) => (
                <AccordionItem key={category.id} value={category.id} className="border-b-border/70 last:border-b-0">
                  <AccordionTrigger className="px-3 py-2.5 text-sm font-semibold text-text hover:no-underline [&[data-state=open]]:text-primary">
                    <span className="flex items-center gap-3">
                      <span className="relative size-10 shrink-0 overflow-hidden rounded-xl bg-surface-secondary">
                        <Image src={category.image} alt="" fill sizes="40px" className="object-cover" />
                      </span>
                      {category.name}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="px-3 pb-3">
                    <ul className="space-y-0.5 rounded-xl bg-surface-secondary/50 p-1.5">
                      {category.children.map((sub) => (
                        <li key={sub.id}>
                          <Link
                            href={catalogHref.category(sub.slug) as Route}
                            onClick={close}
                            className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm text-text-secondary transition-colors hover:bg-surface hover:text-primary"
                          >
                            {sub.name}
                            <ChevronLeft className="size-4 text-text-muted" />
                          </Link>
                        </li>
                      ))}
                      <li>
                        <Link
                          href={catalogHref.category(category.slug) as Route}
                          onClick={close}
                          className="flex items-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-bold text-primary"
                        >
                          مشاهده همه‌ی {category.name}
                          <ArrowLeft className="size-4" />
                        </Link>
                      </li>
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        ) : null}

        {/* Brands */}
        {brands.length > 0 ? (
          <div className="pt-6">
            <p className="mb-2 px-5 text-[11px] font-bold tracking-wide text-text-muted">برندها</p>
            <div className="scrollbar-hide flex gap-2 overflow-x-auto px-4 pb-1">
              {brands.map((b) => (
                <Link
                  key={b.id}
                  href={catalogHref.brand(b.slug) as Route}
                  onClick={close}
                  className="shrink-0 rounded-full border border-border bg-surface px-4 py-2 text-xs font-semibold text-text-secondary transition-colors hover:border-gold-dark hover:text-primary"
                >
                  {b.name}
                </Link>
              ))}
            </div>
          </div>
        ) : null}

        {/* Support */}
        <div className="mt-auto p-4 pt-6">
          <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-secondary text-gold-dark">
              <Headset className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-text-muted">پشتیبانی و مشاوره</p>
              {phoneDigits ? (
                <a href={`tel:${phoneDigits}`} dir="ltr" className="block text-sm font-bold text-text">
                  {supportPhone}
                </a>
              ) : (
                <p className="text-sm font-bold text-text">در خدمت شما هستیم</p>
              )}
            </div>
            <Link
              href={"/contact" as Route}
              onClick={close}
              className="shrink-0 rounded-xl border border-border px-3 py-2 text-xs font-semibold text-text-secondary transition-colors hover:border-gold-dark hover:text-primary"
            >
              تماس با ما
            </Link>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
