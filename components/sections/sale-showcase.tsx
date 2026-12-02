"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Heart,
  PiggyBank,
  ShoppingBag,
  Sparkle,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { MaskedWords } from "@/components/sections/masked-words";
import { formatCompactNumber, formatNumber, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/stores/cart-store";
import type { SelectedOption } from "@/types";
import { useWishlistStore } from "@/stores/wishlist-store";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export type SaleItem = {
  id: string;
  name: string;
  slug: string;
  brand: string | null;
  image: string;
  hoverImage: string | null;
  price: number;
  discountPrice: number;
  percent: number;
  stock: number;
  rating: number;
  /**
   * Options for quick-add when there is nothing to choose; null when the
   * customer still has to pick a size / color on the product page.
   */
  options: SelectedOption[] | null;
};

export type SaleStats = { total: number; maxPercent: number; avgPercent: number };

const SALE_HREF = "/products?onSale=true" as Route;
const LOW_STOCK = 5;
const INK = "#1c0e05";

/** 24-point starburst for the discount sticker (deterministic → SSR-safe). */
const STARBURST = Array.from({ length: 48 }, (_, i) => {
  const r = i % 2 === 0 ? 50 : 44;
  const a = (Math.PI * 2 * i) / 48 - Math.PI / 2;
  return `${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`;
}).join(" ");

const GRID_BG: React.CSSProperties = {
  backgroundImage:
    "linear-gradient(rgb(255 255 255 / 0.06) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.06) 1px, transparent 1px)",
  backgroundSize: "56px 56px",
  maskImage: "radial-gradient(ellipse 70% 60% at 50% 40%, black 20%, transparent 75%)",
  WebkitMaskImage: "radial-gradient(ellipse 70% 60% at 50% 40%, black 20%, transparent 75%)",
};

const NOISE_BG: React.CSSProperties = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
};

/** Same width rule for product cards and the closing «see all» card. */
const CARD_WIDTH =
  "w-[72%] sm:w-[44%] md:w-[31%] lg:w-[23%] xl:w-[calc((100%-2rem)/3.15)]";

/* ------------------------------------------------------------------ */
/* Showcase                                                            */
/* ------------------------------------------------------------------ */

export function SaleShowcase({ items, stats }: { items: SaleItem[]; stats: SaleStats }) {
  const root = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ atStart: true, atEnd: false });

  const maxPercent = stats.maxPercent || Math.max(...items.map((i) => i.percent));
  const total = stats.total || items.length;
  const ribbon = [
    "فروش ویژه زیوو",
    `تا ${formatNumber(maxPercent)}٪ تخفیف`,
    `${formatNumber(total)} محصول با قیمت ویژه`,
    "Zivo Sale",
  ];

  /* ---------- rail: progress, edges, buttons, mouse drag ---------- */

  const syncRail = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const pos = Math.abs(el.scrollLeft);
    if (bar.current) {
      const seen = el.scrollWidth > 0 ? (pos + el.clientWidth) / el.scrollWidth : 1;
      bar.current.style.transform = `scaleX(${Math.min(1, seen)})`;
    }
    setEdges((prev) => {
      const next = { atStart: pos <= 4, atEnd: pos >= max - 4 };
      return prev.atStart === next.atStart && prev.atEnd === next.atEnd ? prev : next;
    });
  }, []);

  const step = (dir: 1 | -1) => {
    const el = scroller.current;
    const card = el?.querySelector<HTMLElement>("[data-sale-card]");
    if (!el || !card) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 16;
    // RTL: moving «forward» means scrolling towards negative scrollLeft.
    el.scrollBy({ left: -dir * (card.offsetWidth + gap), behavior: "smooth" });
  };

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    syncRail();
    window.addEventListener("resize", syncRail);

    // Click-and-drag scrolling for mouse users (touch scrolls natively).
    let down = false;
    let moved = false;
    let startX = 0;
    let startScroll = 0;

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      down = true;
      moved = false;
      startX = e.clientX;
      startScroll = el.scrollLeft;
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 6) {
        moved = true;
        el.dataset.dragging = "true";
      }
      if (moved) el.scrollLeft = startScroll - dx;
    };
    const onUp = () => {
      if (!down) return;
      down = false;
      delete el.dataset.dragging;
    };
    // A drag must not also count as a click on the card under the cursor.
    const onClick = (e: MouseEvent) => {
      if (!moved) return;
      e.preventDefault();
      e.stopPropagation();
      moved = false;
    };

    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    el.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("resize", syncRail);
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      el.removeEventListener("click", onClick, true);
    };
  }, [syncRail]);

  /* ---------- GSAP choreography ---------- */

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          motion: "(prefers-reduced-motion: no-preference)",
          finePointer: "(hover: hover) and (pointer: fine)",
        },
        (ctx) => {
          const { motion, finePointer } = ctx.conditions as {
            motion: boolean;
            finePointer: boolean;
          };
          const panel = root.current?.querySelector<HTMLElement>("[data-sale-panel]");
          if (!motion || !panel) return;

          const counters = gsap.utils.toArray<HTMLElement>("[data-sale-count]");
          const cleanups: Array<() => void> = [
            // Put the real numbers back if this condition is reverted.
            () =>
              counters.forEach((el) => {
                el.textContent = formatNumber(Number(el.dataset.to) || 0);
              }),
          ];
          const teardown = () => cleanups.forEach((fn) => fn());

          /* Panel opens like a window */
          gsap.fromTo(
            panel,
            { clipPath: "inset(6% 5% 6% 5% round 64px)", scale: 0.97 },
            {
              clipPath: "inset(0% 0% 0% 0% round 40px)",
              scale: 1,
              duration: 1.4,
              ease: "expo.out",
              clearProps: "clipPath,transform",
              scrollTrigger: { trigger: panel, start: "top 85%", once: true },
            },
          );

          /* Intro copy */
          gsap
            .timeline({
              scrollTrigger: { trigger: panel, start: "top 75%", once: true },
              defaults: { ease: "expo.out" },
            })
            .from("[data-sale-eyebrow]", { y: 16, autoAlpha: 0, duration: 0.8 })
            .from("[data-word]", { yPercent: 115, duration: 1.1, stagger: 0.08 }, "-=0.5")
            .from("[data-sale-big]", { scale: 0.6, autoAlpha: 0, duration: 1.2, ease: "back.out(1.6)" }, "-=0.8")
            .from("[data-sale-fade]", { y: 22, autoAlpha: 0, duration: 0.9, stagger: 0.1 }, "-=0.9");

          /* Count-ups (SSR renders final values; animate from zero) */
          counters.forEach((el) => {
            const to = Number(el.dataset.to) || 0;
            const state = { v: 0 };
            el.textContent = formatNumber(0);
            gsap.to(state, {
              v: to,
              duration: 2.2,
              ease: "power3.out",
              scrollTrigger: { trigger: panel, start: "top 70%", once: true },
              onUpdate: () => {
                el.textContent = formatNumber(Math.round(state.v));
              },
            });
          });

          /* Floating percent glyph */
          gsap.to("[data-sale-pct]", {
            rotation: 14,
            y: -8,
            duration: 1.8,
            ease: "sine.inOut",
            yoyo: true,
            repeat: -1,
          });

          /* Cards fly in from deeper in the rail, stickers pop */
          gsap.from("[data-sale-card], [data-sale-all]", {
            x: -90,
            rotationY: -28,
            transformPerspective: 900,
            autoAlpha: 0,
            duration: 1.1,
            ease: "expo.out",
            stagger: 0.08,
            scrollTrigger: { trigger: scroller.current, start: "top 85%", once: true },
          });
          gsap.from("[data-sale-sticker]", {
            scale: 0,
            rotation: -200,
            duration: 0.9,
            ease: "back.out(2.4)",
            stagger: 0.08,
            delay: 0.45,
            scrollTrigger: { trigger: scroller.current, start: "top 85%", once: true },
          });

          /* Ribbon marquee that speeds up with scroll velocity */
          const marquee = gsap.to("[data-sale-ribbon]", {
            xPercent: 50,
            duration: 26,
            ease: "none",
            repeat: -1,
          });
          ScrollTrigger.create({
            trigger: panel,
            start: "top bottom",
            end: "bottom top",
            onUpdate: (self) => {
              const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 220, 6);
              gsap.to(marquee, {
                timeScale: boost,
                duration: 0.2,
                overwrite: true,
                onComplete: () => {
                  gsap.to(marquee, { timeScale: 1, duration: 1.4, ease: "power2.out" });
                },
              });
            },
          });

          /* Drifting light blobs */
          gsap.utils.toArray<HTMLElement>("[data-sale-blob]").forEach((blob, i) => {
            gsap.to(blob, {
              x: [80, -70, 50][i % 3],
              y: [-60, 50, 70][i % 3],
              scale: 1.2,
              duration: 8 + i * 2.5,
              ease: "sine.inOut",
              yoyo: true,
              repeat: -1,
            });
          });

          if (!finePointer) return teardown;

          /* Cursor spotlight (lagged via a proxy) */
          const spot = panel.querySelector<HTMLElement>("[data-sale-spot]");
          if (spot) {
            const pos = { x: 50, y: 40 };
            const apply = () => {
              spot.style.setProperty("--sx", `${pos.x}%`);
              spot.style.setProperty("--sy", `${pos.y}%`);
            };
            const toX = gsap.quickTo(pos, "x", { duration: 0.9, ease: "power3.out", onUpdate: apply });
            const toY = gsap.quickTo(pos, "y", { duration: 0.9, ease: "power3.out", onUpdate: apply });
            const onMove = (e: PointerEvent) => {
              const r = panel.getBoundingClientRect();
              toX(((e.clientX - r.left) / r.width) * 100);
              toY(((e.clientY - r.top) / r.height) * 100);
            };
            const onEnter = () => gsap.to(spot, { autoAlpha: 1, duration: 0.6 });
            const onLeave = () => gsap.to(spot, { autoAlpha: 0, duration: 0.8 });
            panel.addEventListener("pointermove", onMove);
            panel.addEventListener("pointerenter", onEnter);
            panel.addEventListener("pointerleave", onLeave);
            cleanups.push(() => {
              panel.removeEventListener("pointermove", onMove);
              panel.removeEventListener("pointerenter", onEnter);
              panel.removeEventListener("pointerleave", onLeave);
            });
          }

          /* Magnetic CTA */
          const cta = panel.querySelector<HTMLElement>("[data-sale-cta]");
          if (cta) {
            const toX = gsap.quickTo(cta, "x", { duration: 0.5, ease: "power3.out" });
            const toY = gsap.quickTo(cta, "y", { duration: 0.5, ease: "power3.out" });
            const onMove = (e: PointerEvent) => {
              const r = cta.getBoundingClientRect();
              toX((e.clientX - (r.left + r.width / 2)) * 0.3);
              toY((e.clientY - (r.top + r.height / 2)) * 0.45);
            };
            const onLeave = () =>
              gsap.to(cta, { x: 0, y: 0, duration: 1, ease: "elastic.out(1, 0.4)" });
            cta.addEventListener("pointermove", onMove);
            cta.addEventListener("pointerleave", onLeave);
            cleanups.push(() => {
              cta.removeEventListener("pointermove", onMove);
              cta.removeEventListener("pointerleave", onLeave);
            });
          }

          return teardown;
        },
      );

      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      id="discounted"
      aria-labelledby="sale-showcase-title"
      className="py-10 lg:py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div
          data-sale-panel
          className="relative isolate overflow-hidden rounded-[2rem] text-white shadow-[0_50px_100px_-50px_rgb(28_14_5/0.9)] ring-1 ring-gold/15 sm:rounded-[2.5rem]"
          style={{ backgroundColor: INK }}
        >
          {/* ---------- Background layers ---------- */}
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div
              data-sale-blob
              className="absolute -top-48 -right-24 size-[540px] rounded-full bg-[#b4532a]/35 blur-[110px]"
            />
            <div
              data-sale-blob
              className="absolute -bottom-56 left-1/4 size-[600px] rounded-full bg-gold/25 blur-[120px]"
            />
            <div
              data-sale-blob
              className="absolute top-1/3 -left-32 size-[420px] rounded-full bg-[#8c2234]/35 blur-[100px]"
            />
            <div className="absolute inset-0" style={GRID_BG} />
            <div
              data-sale-spot
              className="invisible absolute inset-0 opacity-0"
              style={{
                background:
                  "radial-gradient(520px circle at var(--sx, 50%) var(--sy, 40%), rgb(215 172 118 / 0.18), transparent 65%)",
              }}
            />
            <div className="absolute inset-0 opacity-[0.14] mix-blend-overlay" style={NOISE_BG} />
          </div>

          {/* ---------- Ribbon marquee ---------- */}
          <div aria-hidden className="relative z-10 -mx-8 mt-7 -rotate-2 sm:mt-9">
            <div className="overflow-hidden border-y border-[#fff3df]/40 bg-gradient-to-l from-gold-dark via-gold to-gold-light py-2.5 shadow-[0_12px_40px_-12px_rgb(215_172_118/0.6)]">
              <div data-sale-ribbon className="flex w-max">
                {[0, 1].map((copy) => (
                  <div key={copy} className="flex shrink-0 items-center">
                    {[0, 1, 2].flatMap((rep) =>
                      ribbon.map((text, ti) => (
                        <span
                          key={`${rep}-${ti}`}
                          className={cn(
                            "flex items-center gap-5 px-5 text-sm font-black whitespace-nowrap sm:text-base",
                            text === "Zivo Sale" && "font-serif text-lg italic sm:text-xl",
                          )}
                          style={{ color: INK }}
                        >
                          {text}
                          <Sparkle className="size-4 fill-current" />
                        </span>
                      )),
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ---------- Content ---------- */}
          <div className="relative grid gap-8 px-5 pt-9 pb-6 sm:px-10 sm:pt-12 sm:pb-10 xl:grid-cols-[300px_minmax(0,1fr)] xl:gap-10 xl:px-12 xl:pb-12">
            {/* Intro */}
            <div className="grid gap-6 sm:grid-cols-2 sm:items-end xl:grid-cols-1 xl:content-start xl:items-start">
              <div>
                <p
                  data-sale-eyebrow
                  className="inline-flex items-center gap-2 rounded-full bg-white/[0.07] px-3 py-1.5 text-xs font-bold text-gold-light ring-1 ring-white/10 backdrop-blur"
                >
                  <span className="relative flex size-2">
                    <span className="absolute inset-0 animate-ping rounded-full bg-[#ff6b4a]" />
                    <span className="relative size-2 rounded-full bg-[#ff6b4a]" />
                  </span>
                  فروش ویژه
                </p>
                <h2
                  id="sale-showcase-title"
                  className="mt-4 text-[2rem] leading-[1.25] font-black text-white sm:text-4xl xl:text-[2.6rem]"
                >
                  <MaskedWords text="محصولات" />{" "}
                  <MaskedWords text="تخفیف‌دار" className="text-shimmer-gold" />
                </h2>
                <p data-sale-fade className="mt-3 max-w-sm text-sm leading-7 text-white/60">
                  فرصت خرید هوشمندانه از منتخب تخفیف‌های این فصل؛ بیشترین
                  تخفیف‌ها را اول ببینید.
                </p>
              </div>

              <div>
                <div data-sale-big className="flex items-end gap-2">
                  <span className="sr-only">تا {formatNumber(maxPercent)} درصد تخفیف</span>
                  <span aria-hidden className="pb-4 text-base font-bold text-white/55">
                    تا
                  </span>
                  <span
                    aria-hidden
                    data-sale-count
                    data-to={maxPercent}
                    className="bg-gradient-to-b from-[#fff3df] via-gold to-gold-dark bg-clip-text text-[5.5rem] leading-[0.95] font-black text-transparent sm:text-[6.5rem]"
                  >
                    {formatNumber(maxPercent)}
                  </span>
                  <span
                    aria-hidden
                    data-sale-pct
                    className="inline-block pb-3 text-5xl font-black text-[#ff6b4a] drop-shadow-[0_6px_20px_rgb(255_107_74/0.5)]"
                  >
                    ٪
                  </span>
                  <span aria-hidden className="pb-4 text-base font-bold text-white/55">
                    تخفیف
                  </span>
                </div>

                <dl className="mt-5 grid grid-cols-2 gap-3">
                  <div data-sale-fade className="rounded-2xl bg-white/[0.05] p-4 ring-1 ring-white/10 backdrop-blur-sm">
                    <dt className="text-[11px] font-medium text-white/50">محصول تخفیف‌دار</dt>
                    <dd className="mt-1 text-2xl font-black text-white">
                      <span data-sale-count data-to={total}>
                        {formatNumber(total)}
                      </span>
                    </dd>
                  </div>
                  <div data-sale-fade className="rounded-2xl bg-white/[0.05] p-4 ring-1 ring-white/10 backdrop-blur-sm">
                    <dt className="text-[11px] font-medium text-white/50">میانگین تخفیف</dt>
                    <dd className="mt-1 text-2xl font-black text-white">
                      <span data-sale-count data-to={stats.avgPercent}>
                        {formatNumber(stats.avgPercent)}
                      </span>
                      <span className="text-gold">٪</span>
                    </dd>
                  </div>
                </dl>

                <Link
                  data-sale-fade
                  data-sale-cta
                  href={SALE_HREF}
                  className="group relative mt-6 hidden w-fit items-center gap-2.5 overflow-hidden rounded-full bg-gradient-to-l from-gold via-gold-light to-gold px-6 py-3 text-sm font-extrabold shadow-[0_14px_34px_-12px_rgb(215_172_118/0.75)] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1c0e05] focus-visible:outline-none xl:inline-flex"
                  style={{ color: INK }}
                >
                  <span aria-hidden className="shine-sweep absolute inset-y-0 left-0 w-1/3 bg-white/55" />
                  <span className="relative">مشاهده همه تخفیف‌ها</span>
                  <ArrowLeft className="relative size-4 transition-transform duration-300 group-hover:-translate-x-1" />
                </Link>
              </div>
            </div>

            {/* Rail */}
            <div className="min-w-0">
              <div
                ref={scroller}
                onScroll={syncRail}
                onDragStart={(e) => e.preventDefault()}
                role="list"
                aria-label="محصولات تخفیف‌دار"
                className="scrollbar-hide -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pt-4 pb-3 sm:-mx-10 sm:scroll-px-10 sm:px-10 xl:mx-0 xl:scroll-px-0 xl:px-0 [&:not([data-dragging])]:scroll-smooth data-[dragging]:cursor-grabbing data-[dragging]:snap-none data-[dragging]:select-none"
              >
                {items.map((item) => (
                  <SaleCard key={item.id} item={item} />
                ))}

                <Link
                  data-sale-all
                  role="listitem"
                  href={SALE_HREF}
                  className={cn(
                    "group/all relative flex shrink-0 snap-start flex-col items-center justify-center gap-4 rounded-[1.6rem] border border-dashed border-gold/35 bg-gradient-to-b from-gold/[0.12] to-transparent p-6 text-center transition-colors hover:border-gold/70 hover:bg-gold/[0.08] focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none",
                    CARD_WIDTH,
                  )}
                >
                  <span
                    className="grid size-16 place-items-center rounded-full bg-gold transition-transform duration-500 ease-out-expo group-hover/all:scale-110 group-hover/all:-rotate-45"
                    style={{ color: INK }}
                  >
                    <ArrowLeft className="size-6" aria-hidden />
                  </span>
                  <span className="text-lg font-extrabold text-white">مشاهده همه تخفیف‌ها</span>
                  <span className="text-xs text-white/50">
                    {formatNumber(total)} محصول با قیمت ویژه
                  </span>
                </Link>
              </div>

              {/* Progress + controls */}
              <div className="mt-5 flex items-center gap-4">
                <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/10" aria-hidden>
                  <div
                    ref={bar}
                    className="h-full origin-right scale-x-[0.3] rounded-full bg-gradient-to-l from-gold to-[#fff3df] transition-transform duration-300"
                  />
                </div>
                <div className="flex gap-2">
                  <RailButton label="محصولات قبلی" disabled={edges.atStart} onClick={() => step(-1)}>
                    <ChevronRight className="size-5" />
                  </RailButton>
                  <RailButton label="محصولات بعدی" disabled={edges.atEnd} onClick={() => step(1)}>
                    <ChevronLeft className="size-5" />
                  </RailButton>
                </div>
              </div>

              <Link
                href={SALE_HREF}
                className="mt-6 flex h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-l from-gold via-gold-light to-gold text-sm font-extrabold xl:hidden"
                style={{ color: INK }}
              >
                مشاهده همه تخفیف‌ها
                <ArrowLeft className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function RailButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-11 place-items-center rounded-full bg-white/[0.07] text-white ring-1 ring-white/15 backdrop-blur transition-all hover:bg-gold hover:text-[#1c0e05] hover:ring-gold focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none active:scale-90 disabled:pointer-events-none disabled:opacity-30"
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Card                                                                */
/* ------------------------------------------------------------------ */

function SaleCard({ item }: { item: SaleItem }) {
  const gradId = useId();
  const router = useRouter();
  const isWishlisted = useWishlistStore((s) => s.productIds.includes(item.id));
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  const addItem = useCartStore((s) => s.addItem);

  const href = `/products/${item.slug}` as Route;
  const saving = item.price - item.discountPrice;
  const lowStock = item.stock > 0 && item.stock <= LOW_STOCK;

  const onWishlist = () => {
    toggleWishlist(item.id);
    if (isWishlisted) toast.info("از علاقه‌مندی‌ها حذف شد");
    else toast.success("به علاقه‌مندی‌ها اضافه شد");
  };

  const onQuickAdd = () => {
    if (!item.options) {
      router.push(href);
      return;
    }
    addItem({
      productId: item.id,
      name: item.name,
      slug: item.slug,
      image: item.image,
      price: item.price,
      discountPrice: item.discountPrice,
      options: item.options,
      quantity: 1,
      stock: item.stock,
    });
    toast.success("به سبد خرید اضافه شد", {
      action: {
        label: "مشاهده سبد",
        onClick: () => useCartStore.getState().setDrawerOpen(true),
      },
    });
  };

  return (
    <article
      data-sale-card
      role="listitem"
      aria-label={item.name}
      className={cn("group/sale relative shrink-0 snap-start", CARD_WIDTH)}
    >
      <div className="relative h-full rounded-[1.6rem] bg-white/[0.06] p-2 ring-1 ring-white/10 backdrop-blur-sm transition-all duration-500 ease-out-expo group-hover/sale:-translate-y-1.5 group-hover/sale:bg-white/[0.09] group-hover/sale:shadow-[0_30px_60px_-30px_rgb(215_172_118/0.5)] group-hover/sale:ring-gold/40">
        {/* Image */}
        <div className="relative">
          <Link
            href={href}
            tabIndex={-1}
            aria-hidden
            draggable={false}
            className="relative block aspect-[4/5] overflow-hidden rounded-[1.15rem] bg-white/5"
          >
            <Image
              src={item.image}
              alt=""
              fill
              draggable={false}
              sizes="(max-width: 640px) 72vw, (max-width: 1024px) 40vw, 260px"
              className="object-cover transition-transform duration-700 ease-out-expo group-hover/sale:scale-110"
            />
            {item.hoverImage ? (
              <Image
                src={item.hoverImage}
                alt=""
                fill
                draggable={false}
                sizes="(max-width: 640px) 72vw, (max-width: 1024px) 40vw, 260px"
                className="object-cover opacity-0 transition-opacity duration-700 group-hover/sale:opacity-100"
              />
            ) : null}
            <span className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#1c0e05]/75 to-transparent" />
          </Link>

          {/* Spinning starburst sticker */}
          <div
            data-sale-sticker
            className="pointer-events-none absolute -end-3 -top-3 size-[70px]"
          >
            <svg
              viewBox="0 0 100 100"
              aria-hidden
              className="absolute inset-0 size-full animate-[spin_14s_linear_infinite] drop-shadow-[0_10px_18px_rgb(192_57_43/0.55)]"
            >
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#ff7a54" />
                  <stop offset="100%" stopColor="#c0392b" />
                </linearGradient>
              </defs>
              <polygon points={STARBURST} fill={`url(#${gradId})`} />
              <circle cx="50" cy="50" r="35" fill="none" stroke="rgb(255 255 255 / 0.45)" strokeWidth="1.2" strokeDasharray="3 3" />
            </svg>
            <span className="absolute inset-0 grid place-items-center text-[17px] font-black text-white">
              {formatNumber(item.percent)}٪
            </span>
          </div>

          <button
            type="button"
            onClick={onWishlist}
            aria-pressed={isWishlisted}
            aria-label={
              isWishlisted
                ? `حذف ${item.name} از علاقه‌مندی‌ها`
                : `افزودن ${item.name} به علاقه‌مندی‌ها`
            }
            className={cn(
              "absolute start-2.5 top-2.5 grid size-9 place-items-center rounded-full bg-black/30 text-white ring-1 ring-white/20 backdrop-blur-md transition-all hover:scale-110 hover:bg-white hover:text-[#c0392b] focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none",
              isWishlisted && "bg-white text-[#c0392b]",
            )}
          >
            <Heart className={cn("size-4", isWishlisted && "fill-current")} />
          </button>

          {lowStock ? (
            <span className="absolute start-2.5 bottom-2.5 inline-flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white ring-1 ring-white/15 backdrop-blur-md">
              <span className="size-1.5 animate-pulse rounded-full bg-amber-400" />
              فقط {formatNumber(item.stock)} عدد باقی‌مانده
            </span>
          ) : null}
        </div>

        {/* Info */}
        <div className="px-2 pt-3.5 pb-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="truncate font-medium text-gold-light/70">{item.brand}</span>
            {item.rating > 0 ? (
              <span className="inline-flex shrink-0 items-center gap-1 text-white/60">
                <Star className="size-3 fill-gold text-gold" aria-hidden />
                {formatNumber(item.rating)}
              </span>
            ) : null}
          </div>

          <h3 className="mt-1.5 truncate text-sm font-bold text-white">
            <Link
              href={href}
              draggable={false}
              className="transition-colors hover:text-gold-light focus-visible:text-gold-light focus-visible:outline-none"
            >
              {item.name}
            </Link>
          </h3>

          <div className="mt-3 flex items-end justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] text-white/40 line-through decoration-[#ff6b4a]/70">
                {formatPrice(item.price)}
              </p>
              <p className="truncate text-base font-black text-gold-light">
                {formatNumber(item.discountPrice)}
                <span className="ms-1 text-[11px] font-medium text-white/55">تومان</span>
              </p>
            </div>
            <button
              type="button"
              onClick={onQuickAdd}
              aria-label={
                item.options ? `افزودن ${item.name} به سبد خرید` : `انتخاب گزینه‌ها و خرید ${item.name}`
              }
              className="grid size-10 shrink-0 place-items-center rounded-full bg-gold transition-all duration-300 hover:scale-110 hover:bg-[#fff3df] hover:shadow-[0_0_0_6px_rgb(215_172_118/0.2)] focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none active:scale-95"
              style={{ color: INK }}
            >
              <ShoppingBag className="size-4" />
            </button>
          </div>

          <p className="mt-3 flex items-center gap-1.5 rounded-xl bg-[#ff6b4a]/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#ffb59f] ring-1 ring-[#ff6b4a]/20">
            <PiggyBank className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{formatCompactNumber(saving)} تومان سود شما</span>
          </p>
        </div>
      </div>
    </article>
  );
}
