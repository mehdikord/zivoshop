import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Package,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { AdminLoginForm } from "@/components/admin/auth/admin-login-form";

export const metadata: Metadata = {
  title: "ورود",
  robots: { index: false, follow: false },
};

/**
 * Only same-origin admin paths are accepted as a post-login destination, so
 * `?next=` can never be abused as an open redirect.
 */
function safeNextPath(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (
    !value ||
    !value.startsWith("/admin") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    value.startsWith("/admin/login")
  ) {
    return "/admin";
  }
  return value;
}

const FEATURES = [
  {
    icon: ShoppingBag,
    title: "مدیریت سفارش‌ها",
    text: "پیگیری وضعیت، ارسال و تاریخچه‌ی هر سفارش در یک جا",
  },
  {
    icon: Package,
    title: "محصولات و موجودی",
    text: "افزودن محصول، تنوع رنگ و سایز و کنترل موجودی انبار",
  },
  {
    icon: BarChart3,
    title: "گزارش و فعالیت‌ها",
    text: "نمای کلی فروش و ثبت کامل فعالیت‌های مدیران",
  },
] as const;

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { next } = await searchParams;
  const nextPath = safeNextPath(next);
  const year = new Intl.NumberFormat("fa-IR", { useGrouping: false }).format(
    new Date().getFullYear()
  );

  return (
    <main className="relative flex min-h-dvh w-full bg-background">
      {/* ================= Form side (start / right in RTL) ================= */}
      <section className="relative flex min-h-dvh flex-1 flex-col overflow-hidden px-5 py-6 sm:px-10">
        {/* Ambient decoration */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-40 -right-40 h-[28rem] w-[28rem] rounded-full bg-gold/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-48 -left-32 h-[26rem] w-[26rem] rounded-full bg-primary/10 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:radial-gradient(var(--border)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)]"
        />

        {/* Top bar */}
        <header className="relative z-10 flex items-center justify-between">
          <Logo size="sm" className="lg:invisible" />
          <Link
            href="/"
            className="group inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-surface/70 px-3.5 py-1.5 text-xs font-medium text-text-secondary backdrop-blur transition-colors hover:border-gold hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            بازگشت به فروشگاه
          </Link>
        </header>

        {/* Form */}
        <div className="relative z-10 flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[420px] animate-zivo-fade-up">
            <AdminLoginForm nextPath={nextPath} />
          </div>
        </div>

        <footer className="relative z-10 text-center text-xs text-text-muted">
          © {year} زیوو — تمامی حقوق محفوظ است
        </footer>
      </section>

      {/* ================= Brand side (end / left in RTL) ================= */}
      <aside className="relative hidden w-[46%] max-w-[720px] overflow-hidden bg-[#1f0f04] text-[#f4e8da] lg:flex lg:flex-col">
        {/* Layered gradients */}
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(120%_80%_at_100%_0%,#6b3a12_0%,transparent_55%),radial-gradient(90%_70%_at_0%_100%,#3d1f08_0%,transparent_60%),linear-gradient(160deg,#2a1406_0%,#160a02_100%)]"
        />
        {/* Fine grid */}
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(#eecda1_1px,transparent_1px),linear-gradient(90deg,#eecda1_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(ellipse_at_30%_40%,black_10%,transparent_70%)]"
        />
        {/* Gold glow */}
        <div
          aria-hidden
          className="absolute top-1/3 -left-24 h-80 w-80 rounded-full bg-[#d7ac76]/25 blur-[100px]"
        />
        {/* Concentric rings */}
        <svg
          aria-hidden
          viewBox="0 0 600 600"
          className="absolute -bottom-40 -left-40 h-[600px] w-[600px] text-[#d7ac76]"
          fill="none"
        >
          <circle cx="300" cy="300" r="120" stroke="currentColor" strokeOpacity="0.18" />
          <circle cx="300" cy="300" r="190" stroke="currentColor" strokeOpacity="0.12" />
          <circle cx="300" cy="300" r="260" stroke="currentColor" strokeOpacity="0.08" />
          <g className="origin-center animate-[spin_80s_linear_infinite] [transform-box:fill-box]">
            <circle
              cx="300"
              cy="300"
              r="225"
              stroke="currentColor"
              strokeOpacity="0.35"
              strokeDasharray="2 14"
              strokeLinecap="round"
            />
          </g>
        </svg>

        <div className="relative z-10 flex flex-1 flex-col justify-between p-12 xl:p-16">
          <Logo tone="light" size="lg" className="self-start" />

          <div className="max-w-md animate-zivo-fade-up animate-delay-100">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#d7ac76]/30 bg-[#d7ac76]/10 px-3 py-1 text-xs font-medium text-[#eecda1]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#d7ac76] shadow-[0_0_10px_2px_rgb(215_172_118/0.6)]" />
              پنل مدیریت فروشگاه
            </span>

            <h2 className="mt-6 text-4xl leading-[1.35] font-extrabold text-[#f4e8da] xl:text-[2.75rem]">
              همه‌چیزِ فروشگاه،
              <br />
              <span className="bg-gradient-to-l from-[#f3dcb8] via-[#d7ac76] to-[#a06f39] bg-clip-text text-transparent">
                در یک نگاه.
              </span>
            </h2>
            <p className="mt-4 text-[15px] leading-8 text-[#cbb9a4]">
              سفارش‌ها، محصولات، مشتریان و محتوای سایت را از یک داشبورد یکپارچه
              و سریع مدیریت کنید.
            </p>

            <ul className="mt-10 space-y-3">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <li
                  key={title}
                  className="flex items-start gap-4 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4 backdrop-blur-sm transition-colors hover:border-[#d7ac76]/25 hover:bg-white/[0.05]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#d7ac76]/25 to-[#a06f39]/10 text-[#eecda1] ring-1 ring-[#d7ac76]/25">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-[#f4e8da]">
                      {title}
                    </span>
                    <span className="mt-0.5 block text-xs leading-6 text-[#a8957f]">
                      {text}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <p className="flex items-center gap-2 text-xs text-[#9a8872]">
            <ShieldCheck className="h-4 w-4 text-[#d7ac76]" />
            دسترسی فقط برای مدیران مجاز — تمام ورودها ثبت می‌شوند.
          </p>
        </div>
      </aside>
    </main>
  );
}
