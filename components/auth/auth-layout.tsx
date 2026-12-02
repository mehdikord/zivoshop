"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import {
  BadgeCheck,
  Heart,
  MapPin,
  PackageSearch,
  Sparkles,
  Truck,
} from "lucide-react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useAuthStore } from "@/stores/auth-store";
import { Logo } from "@/components/layout/logo";
import { cn } from "@/lib/utils";

gsap.registerPlugin(useGSAP);

type Mode = "login" | "register";

const VISUAL: Record<
  Mode,
  { image: string; kicker: string; title: string; text: string }
> = {
  login: {
    image: "/images/editorial-coat.jpg",
    kicker: "Welcome back",
    title: "دوباره خوش آمدید",
    text: "سفارش‌ها، علاقه‌مندی‌ها و آدرس‌هایتان منتظر شما هستند.",
  },
  register: {
    image: "/images/editorial-f.jpg",
    kicker: "Join Zivo",
    title: "به دنیای زیوو بپیوندید",
    text: "با یک حساب، خریدتان سریع‌تر و تجربه‌تان شخصی‌تر می‌شود.",
  },
};

const PERKS = [
  { icon: PackageSearch, label: "پیگیری لحظه‌ای سفارش‌ها" },
  { icon: Heart, label: "ذخیره علاقه‌مندی‌ها" },
  { icon: MapPin, label: "آدرس‌های ذخیره‌شده برای خرید سریع" },
];

const CHIPS = [
  { icon: BadgeCheck, label: "تضمین اصالت کالا", className: "top-[18%] -right-2" },
  { icon: Truck, label: "ارسال سریع", className: "top-[40%] left-6" },
];

/**
 * Shared auth page shell (PRD §28): an editorial photo panel beside the
 * form on desktop, a photo header above an overlapping form card on
 * mobile. Redirects away once the visitor is signed in.
 */
export function AuthLayout({
  mode,
  title,
  subtitle,
  children,
  footerLink,
  footerText,
}: {
  mode: Mode;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footerLink: { href: string; label: string };
  footerText: string;
}) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const root = useRef<HTMLDivElement>(null);
  const visual = VISUAL[mode];

  useEffect(() => {
    if (!user) return;
    // Honour ?redirect= so a checkout login lands back on checkout.
    const redirect = new URLSearchParams(window.location.search).get("redirect");
    router.replace((redirect && redirect.startsWith("/") ? redirect : "/") as Route);
  }, [user, router]);

  useGSAP(
    () => {
      if (!root.current) return; // signed in → layout renders nothing
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap
          .timeline({ defaults: { ease: "expo.out" } })
          .fromTo(
            "[data-auth-visual]",
            { clipPath: "inset(0% 0% 100% 0% round 32px)" },
            { clipPath: "inset(0% 0% 0% 0% round 32px)", duration: 1.3, ease: "expo.inOut", clearProps: "clipPath" },
          )
          // fromTo with explicit end values: robust against CSS transitions
          // and React StrictMode's double effect run in development.
          .fromTo("[data-auth-photo]", { scale: 1.25 }, { scale: 1, duration: 1.8 }, "<0.1")
          .fromTo(
            "[data-auth-copy] > *",
            { y: 30, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 1, stagger: 0.08 },
            "-=1.1",
          )
          .fromTo(
            "[data-auth-chip]",
            { scale: 0.6, autoAlpha: 0 },
            { scale: 1, autoAlpha: 1, duration: 0.9, stagger: 0.12, ease: "back.out(2)" },
            "-=0.9",
          )
          .fromTo(
            "[data-auth-reveal]",
            { y: 22, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.9, stagger: 0.06, clearProps: "transform" },
            0.25,
          );

        gsap.utils.toArray<HTMLElement>("[data-auth-chip]").forEach((chip, i) => {
          gsap.to(chip, {
            y: i % 2 ? 10 : -10,
            duration: 2.6 + i * 0.4,
            ease: "sine.inOut",
            yoyo: true,
            repeat: -1,
          });
        });

        gsap.fromTo(
          "[data-auth-pill]",
          { xPercent: mode === "login" ? -100 : 100 },
          { xPercent: 0, duration: 0.7, ease: "expo.out" },
        );
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [mode] },
  );

  if (user) return null;

  return (
    <div ref={root} className="relative isolate overflow-hidden">
      {/* Ambient background */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 -left-32 size-[460px] rounded-full bg-gold-light/40 blur-3xl" />
        <div className="absolute -right-40 bottom-0 size-[420px] rounded-full bg-gold/15 blur-3xl" />
      </div>

      <div className="mx-auto max-w-6xl px-3 pt-3 pb-10 sm:px-6 sm:pt-8 lg:py-12">
        <div className="grid overflow-hidden lg:min-h-[680px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:rounded-[2.5rem] lg:bg-surface lg:p-3 lg:shadow-soft-lg lg:ring-1 lg:ring-border/60">
          {/* ---------- Form side ---------- */}
          <section className="relative z-10 -mt-10 rounded-[2rem] bg-surface px-5 pt-7 pb-8 shadow-soft-lg ring-1 ring-border/60 sm:mx-auto sm:w-full sm:max-w-lg sm:px-9 sm:pt-9 lg:mt-0 lg:max-w-none lg:self-center lg:rounded-none lg:bg-transparent lg:px-12 lg:py-10 lg:shadow-none lg:ring-0 xl:px-16">
            {/* Login / register switch */}
            <div
              data-auth-reveal
              className="relative mb-8 grid grid-cols-2 rounded-2xl bg-surface-secondary/70 p-1.5 text-sm font-bold"
              role="navigation"
              aria-label="ورود یا ثبت‌نام"
            >
              <span
                aria-hidden
                data-auth-pill
                className={cn(
                  "absolute inset-y-1.5 w-[calc(50%-0.375rem)] rounded-xl bg-surface shadow-soft ring-1 ring-border/50",
                  mode === "login" ? "right-1.5" : "left-1.5",
                )}
              />
              <Link
                href={"/login" as Route}
                aria-current={mode === "login" ? "page" : undefined}
                className={cn(
                  "relative z-10 rounded-xl py-2.5 text-center transition-colors focus-visible:ring-2 focus-visible:ring-gold-dark focus-visible:outline-none",
                  mode === "login" ? "text-primary" : "text-text-muted hover:text-text",
                )}
              >
                ورود
              </Link>
              <Link
                href={"/register" as Route}
                aria-current={mode === "register" ? "page" : undefined}
                className={cn(
                  "relative z-10 rounded-xl py-2.5 text-center transition-colors focus-visible:ring-2 focus-visible:ring-gold-dark focus-visible:outline-none",
                  mode === "register" ? "text-primary" : "text-text-muted hover:text-text",
                )}
              >
                ثبت‌نام
              </Link>
            </div>

            <div className="mb-7">
              <p
                data-auth-reveal
                className="inline-flex items-center gap-1.5 text-xs font-bold text-gold-dark"
              >
                <Sparkles className="size-3.5" aria-hidden />
                حساب کاربری زیوو
              </p>
              <h1
                data-auth-reveal
                className="mt-2 text-[1.75rem] leading-tight font-black text-primary sm:text-[2rem]"
              >
                {title}
              </h1>
              {subtitle ? (
                <p data-auth-reveal className="mt-2 text-sm leading-7 text-text-secondary">
                  {subtitle}
                </p>
              ) : null}
            </div>

            {children}

            <p data-auth-reveal className="mt-7 text-center text-sm text-text-secondary">
              {footerText}{" "}
              <Link
                href={footerLink.href as Route}
                className="font-extrabold text-gold-dark underline-offset-4 transition-colors hover:text-primary hover:underline"
              >
                {footerLink.label}
              </Link>
            </p>

            <p data-auth-reveal className="mt-5 text-center text-[11px] leading-6 text-text-muted">
              ورود یا ثبت‌نام در زیوو به معنای پذیرش{" "}
              <Link href={"/rules" as Route} className="font-semibold text-text-secondary underline underline-offset-4 hover:text-primary">
                قوانین و مقررات
              </Link>{" "}
              است.
            </p>
          </section>

          {/* ---------- Visual side ---------- */}
          <aside
            data-auth-visual
            className="relative order-first h-[250px] overflow-hidden rounded-[2rem] bg-primary sm:h-[300px] lg:order-last lg:h-auto"
          >
            <div data-auth-photo className="absolute inset-0">
              <Image
                src={visual.image}
                alt=""
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 560px"
                className="object-cover object-[center_25%]"
              />
            </div>
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#1c0e05] via-[#1c0e05]/60 to-[#1c0e05]/15" />
            <div aria-hidden className="absolute inset-0 bg-[#1c0e05]/25 lg:hidden" />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-gold/25 via-transparent to-transparent mix-blend-soft-light" />

            <div className="absolute top-5 right-5 z-10 sm:top-7 sm:right-7">
              <Logo tone="light" size="md" />
            </div>

            {/* Floating glass chips (desktop) */}
            {CHIPS.map(({ icon: Icon, label, className }) => (
              <div
                key={label}
                data-auth-chip
                className={cn(
                  "absolute z-10 hidden items-center gap-2.5 rounded-2xl bg-white/15 py-2.5 ps-2.5 pe-4 text-sm font-bold text-white shadow-[0_20px_40px_-20px_rgb(0_0_0/0.6)] ring-1 ring-white/30 backdrop-blur-xl lg:flex",
                  className,
                )}
              >
                <span className="grid size-8 place-items-center rounded-xl bg-gold text-primary">
                  <Icon className="size-4" aria-hidden />
                </span>
                {label}
              </div>
            ))}

            <div
              data-auth-copy
              className="absolute inset-x-0 bottom-0 z-10 p-6 pb-14 text-white sm:p-8 sm:pb-16 lg:p-10"
            >
              <p className="font-serif text-xl text-gold-light italic sm:text-2xl lg:text-3xl" dir="ltr">
                {visual.kicker}
              </p>
              <p className="mt-1 text-2xl leading-tight font-black text-white sm:text-3xl lg:text-4xl">
                {visual.title}
              </p>
              <p className="mt-2 max-w-sm text-sm leading-7 text-white/75">{visual.text}</p>
              <ul className="mt-6 hidden space-y-2.5 lg:block">
                {PERKS.map(({ icon: Icon, label }) => (
                  <li key={label} className="flex items-center gap-3 text-sm font-semibold text-white/90">
                    <span className="grid size-8 place-items-center rounded-full bg-white/10 ring-1 ring-white/20 backdrop-blur">
                      <Icon className="size-4 text-gold-light" aria-hidden />
                    </span>
                    {label}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
