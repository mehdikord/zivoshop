"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { useHydrated } from "@/hooks/use-hydrated";
import { AccountNav } from "@/components/account/account-nav";
import { AccountShellSkeleton } from "@/components/account/account-skeletons";
import { Breadcrumb } from "@/components/navigation/breadcrumb";

const PAGES: Record<string, { crumb: string; title: string; description: string }> = {
  account: {
    crumb: "حساب کاربری",
    title: "داشبورد",
    description: "خلاصه‌ای از سفارش‌ها، علاقه‌مندی‌ها و اطلاعات حساب شما",
  },
  orders: {
    crumb: "سفارش‌ها",
    title: "سفارش‌های من",
    description: "وضعیت، جزئیات و تاریخچه همه سفارش‌هایتان",
  },
  profile: {
    crumb: "اطلاعات حساب",
    title: "اطلاعات حساب",
    description: "اطلاعات شخصی و گذرواژه حساب‌تان را مدیریت کنید",
  },
  addresses: {
    crumb: "آدرس‌ها",
    title: "آدرس‌های من",
    description: "آدرس‌های ارسال را اضافه، ویرایش و مدیریت کنید",
  },
  wishlist: {
    crumb: "علاقه‌مندی‌ها",
    title: "علاقه‌مندی‌ها",
    description: "محصولاتی که برای بعد ذخیره کرده‌اید",
  },
};

const ORDER_DETAIL = {
  crumb: "جزئیات سفارش",
  title: "جزئیات سفارش",
  description: "وضعیت ارسال، محصولات و خلاصه پرداخت این سفارش",
};

/**
 * Account panel layout — auth guard + responsive shell
 * (desktop sidebar, mobile profile strip + pill tabs).
 */
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const checked = useAuthStore((s) => s.checked);
  const hydrated = useHydrated();

  // Only send visitors to /login once the server session check has
  // finished — a valid cookie without a stored user must not bounce.
  useEffect(() => {
    if (hydrated && checked && !user) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [hydrated, checked, user, router, pathname]);

  if (!hydrated || (!user && !checked)) return <AccountShellSkeleton />;
  if (!user) return null;

  const segments = pathname.split("/").filter(Boolean);
  const isOrderDetail = segments[0] === "account" && segments[1] === "orders" && segments.length > 2;
  const meta = isOrderDetail ? ORDER_DETAIL : (PAGES[segments.at(-1) ?? ""] ?? PAGES.account!);

  const breadcrumbs = segments.map((seg, i) => {
    const isLast = i === segments.length - 1;
    const label = isLast && isOrderDetail ? ORDER_DETAIL.crumb : (PAGES[seg]?.crumb ?? seg);
    return {
      label,
      href: isLast ? undefined : "/" + segments.slice(0, i + 1).join("/"),
    };
  });

  return (
    <div className="relative isolate overflow-x-clip">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-80 bg-gradient-to-b from-surface-secondary/80 via-surface-secondary/25 to-transparent"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -left-24 -z-10 size-[380px] rounded-full bg-gold-light/35 blur-3xl"
      />

      <div className="mx-auto max-w-7xl px-4 pt-5 pb-14 sm:px-6 lg:pt-8">
        <Breadcrumb items={breadcrumbs} />

        <header className="mt-4 mb-5 lg:mb-8">
          <h1 className="text-[1.65rem] leading-tight font-black text-primary sm:text-3xl">
            {meta.title}
          </h1>
          <p className="mt-1.5 text-sm text-text-secondary">{meta.description}</p>
        </header>

        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-8">
          <AccountNav />
          <div className="min-w-0 flex-1">{children}</div>
        </div>
      </div>
    </div>
  );
}
