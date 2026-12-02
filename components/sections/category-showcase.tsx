"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { Route } from "next";
import { ArrowLeft, ArrowUpLeft, Sparkles } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { MaskedWords } from "@/components/sections/masked-words";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export type CategoryTile = {
  id: string;
  name: string;
  slug: string;
  image: string;
  description: string | null;
  productCount: number;
  children: { id: string; name: string; slug: string }[];
};

/* ------------------------------------------------------------------ */
/* Bento layout                                                        */
/* ------------------------------------------------------------------ */

type Span = "hero" | "wide" | "full" | "base";

const SPAN_CLASS: Record<Span, string> = {
  hero: "lg:col-span-2 lg:row-span-2",
  wide: "lg:col-span-2",
  full: "lg:col-span-4",
  base: "",
};

/**
 * Picks a desktop span for every tile so the 4-column bento grid is
 * always filled edge to edge, whatever the number of categories:
 * one 2×2 hero, four tiles beside it, then rows of [1·2·1].
 */
function bentoSpans(count: number): Span[] {
  if (count === 1) return ["full"];
  if (count === 2) return ["hero", "hero"];
  if (count === 3) return ["hero", "wide", "wide"];
  if (count === 4) return ["hero", "base", "base", "wide"];

  const spans: Span[] = ["hero", "base", "base", "base", "base"];
  let rest = count - 5;
  while (rest > 0) {
    if (rest === 1) {
      spans.push("full");
      rest -= 1;
    } else if (rest === 2) {
      spans.push("wide", "wide");
      rest -= 2;
    } else if (rest === 4) {
      spans.push("base", "base", "base", "base");
      rest -= 4;
    } else {
      spans.push("base", "wide", "base");
      rest -= 3;
    }
  }
  return spans;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Fills the swipe indicator by how much of the rail has been seen (RTL-safe). */
function updateRailProgress(el: HTMLElement | null, bar: HTMLElement | null) {
  if (!el || !bar) return;
  const max = el.scrollWidth;
  const seen = Math.abs(el.scrollLeft) + el.clientWidth;
  bar.style.transform = `scaleX(${max > 0 ? Math.min(1, seen / max) : 1})`;
}

/* ------------------------------------------------------------------ */
/* Showcase                                                            */
/* ------------------------------------------------------------------ */

export function CategoryShowcase({ categories }: { categories: CategoryTile[] }) {
  const root = useRef<HTMLElement>(null);
  const rail = useRef<HTMLUListElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const spans = bentoSpans(categories.length);
  const total = pad(categories.length);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          motion: "(prefers-reduced-motion: no-preference)",
          desktop: "(min-width: 1024px)",
          finePointer: "(hover: hover) and (pointer: fine)",
        },
        (ctx) => {
          const { motion, desktop, finePointer } = ctx.conditions as {
            motion: boolean;
            desktop: boolean;
            finePointer: boolean;
          };
          if (!motion) return;

          /* Header: masked words rise, underline draws itself */
          gsap
            .timeline({
              scrollTrigger: { trigger: "[data-cat-header]", start: "top 85%", once: true },
              defaults: { ease: "expo.out" },
            })
            .from("[data-cat-eyebrow]", { y: 16, autoAlpha: 0, duration: 0.8 })
            .from("[data-word]", { yPercent: 115, duration: 1.1, stagger: 0.07 }, "-=0.55")
            .fromTo(
              "[data-cat-underline]",
              { strokeDashoffset: 1 },
              { strokeDashoffset: 0, duration: 1.2, ease: "power2.inOut" },
              "-=0.7",
            )
            .from("[data-cat-sub]", { y: 18, autoAlpha: 0, duration: 0.9 }, "-=1")
            .from("[data-cat-cta]", { y: 18, autoAlpha: 0, duration: 0.9 }, "-=0.8");

          /* Cards: curtain (clip-path) reveal + image settle */
          const cards = gsap.utils.toArray<HTMLElement>("[data-cat-card]");
          gsap.set(cards, { clipPath: "inset(100% 0% 0% 0% round 28px)" });
          gsap.set("[data-cat-media]", { scale: 1.3 });
          gsap.set("[data-cat-content]", { y: 28, autoAlpha: 0 });

          ScrollTrigger.batch(cards, {
            start: "top 88%",
            once: true,
            onEnter: (batch) => {
              const els = batch as HTMLElement[];
              gsap.to(els, {
                clipPath: "inset(0% 0% 0% 0% round 28px)",
                duration: 1.25,
                ease: "expo.inOut",
                stagger: 0.09,
                clearProps: "clipPath",
              });
              gsap.to(
                els.map((el) => el.querySelector("[data-cat-media]")),
                { scale: 1, duration: 1.8, ease: "expo.out", stagger: 0.09 },
              );
              gsap.to(
                els.map((el) => el.querySelector("[data-cat-content]")),
                { y: 0, autoAlpha: 1, duration: 1, ease: "expo.out", stagger: 0.09, delay: 0.55 },
              );
            },
          });

          /* Decorative giant marquee drifts with the scroll */
          gsap.fromTo(
            "[data-cat-marquee]",
            { xPercent: -12 },
            {
              xPercent: 6,
              ease: "none",
              scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 1.2 },
            },
          );

          /* Ambient glow blobs */
          gsap.utils.toArray<HTMLElement>("[data-cat-blob]").forEach((blob, i) => {
            gsap.to(blob, {
              x: i % 2 ? -60 : 70,
              y: i % 2 ? 40 : -50,
              scale: 1.15,
              duration: 9 + i * 2,
              ease: "sine.inOut",
              yoyo: true,
              repeat: -1,
            });
          });

          if (!desktop || !finePointer) return;

          /* 3D tilt + parallax image + cursor glare */
          const cleanups: Array<() => void> = [];
          cards.forEach((card) => {
            const inner = card.querySelector<HTMLElement>("[data-cat-inner]");
            const media = card.querySelector<HTMLElement>("[data-cat-media]");
            if (!inner || !media) return;

            const opts = { duration: 0.7, ease: "power3.out" };
            const rotX = gsap.quickTo(inner, "rotationX", opts);
            const rotY = gsap.quickTo(inner, "rotationY", opts);
            const mediaX = gsap.quickTo(media, "x", opts);
            const mediaY = gsap.quickTo(media, "y", opts);

            const onMove = (e: PointerEvent) => {
              const r = card.getBoundingClientRect();
              const px = (e.clientX - r.left) / r.width;
              const py = (e.clientY - r.top) / r.height;
              rotY((px - 0.5) * 7);
              rotX((0.5 - py) * 7);
              mediaX((0.5 - px) * 26);
              mediaY((0.5 - py) * 26);
              inner.style.setProperty("--mx", `${px * 100}%`);
              inner.style.setProperty("--my", `${py * 100}%`);
            };
            const onLeave = () => {
              rotX(0);
              rotY(0);
              mediaX(0);
              mediaY(0);
            };

            card.addEventListener("pointermove", onMove);
            card.addEventListener("pointerleave", onLeave);
            cleanups.push(() => {
              card.removeEventListener("pointermove", onMove);
              card.removeEventListener("pointerleave", onLeave);
            });
          });

          /* Magnetic «view all» button */
          const cta = root.current?.querySelector<HTMLElement>("[data-cat-cta]");
          if (cta) {
            const ctaX = gsap.quickTo(cta, "x", { duration: 0.5, ease: "power3.out" });
            const ctaY = gsap.quickTo(cta, "y", { duration: 0.5, ease: "power3.out" });
            const onMove = (e: PointerEvent) => {
              const r = cta.getBoundingClientRect();
              ctaX((e.clientX - (r.left + r.width / 2)) * 0.3);
              ctaY((e.clientY - (r.top + r.height / 2)) * 0.4);
            };
            const onLeave = () => {
              gsap.to(cta, { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1, 0.4)" });
            };
            cta.addEventListener("pointermove", onMove);
            cta.addEventListener("pointerleave", onLeave);
            cleanups.push(() => {
              cta.removeEventListener("pointermove", onMove);
              cta.removeEventListener("pointerleave", onLeave);
            });
          }

          return () => cleanups.forEach((fn) => fn());
        },
      );

      return () => mm.revert();
    },
    { scope: root },
  );

  /* Mobile rail progress (fills as you swipe) */
  const onRailScroll = () => updateRailProgress(rail.current, progress.current);

  useEffect(() => {
    const sync = () => updateRailProgress(rail.current, progress.current);
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);

  return (
    <section
      ref={root}
      aria-labelledby="category-showcase-title"
      className="relative isolate overflow-hidden bg-gradient-to-b from-surface-secondary/60 via-background to-background py-12 lg:py-20"
    >
      {/* Ambient decoration */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div
          data-cat-blob
          className="absolute -top-32 -right-24 size-[420px] rounded-full bg-gold-light/45 blur-3xl"
        />
        <div
          data-cat-blob
          className="absolute top-1/2 -left-32 size-[360px] rounded-full bg-gold/20 blur-3xl"
        />
        <div
          data-cat-marquee
          dir="ltr"
          className="absolute top-4 left-0 whitespace-nowrap font-serif text-[5.5rem] leading-none font-semibold italic text-transparent opacity-50 select-none [-webkit-text-stroke:1px_var(--gold)] sm:text-[8rem] lg:top-6 lg:text-[11rem]"
        >
          Shop by Category · Zivo Collection · Shop by Category · Zivo Collection
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6">
        {/* Header */}
        <div
          data-cat-header
          className="mb-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-5 pt-6 sm:pt-10 lg:mb-10"
        >
          <div className="max-w-2xl">
            <p
              data-cat-eyebrow
              className="inline-flex items-center gap-2 rounded-full border border-gold-dark/25 bg-surface/70 px-3.5 py-1.5 text-xs font-bold text-gold-dark shadow-soft backdrop-blur-md"
            >
              <Sparkles className="size-3.5" aria-hidden />
              دسته‌بندی‌ها
              <span className="h-3 w-px bg-gold-dark/30" aria-hidden />
              <span className="font-semibold text-text-secondary">
                {formatNumber(categories.length)} کالکشن
              </span>
            </p>

            <h2
              id="category-showcase-title"
              className="mt-4 text-[1.85rem] leading-[1.3] font-black text-primary sm:text-4xl lg:text-5xl"
            >
              <MaskedWords text="خرید بر اساس" />{" "}
              <span className="relative inline-block">
                <MaskedWords
                  text="دسته‌بندی"
                  className="bg-gradient-to-l from-gold-dark via-gold to-gold-dark bg-clip-text text-transparent"
                />
                <svg
                  aria-hidden
                  viewBox="0 0 200 20"
                  preserveAspectRatio="none"
                  className="absolute inset-x-0 -bottom-1.5 h-3 w-full text-gold"
                >
                  <path
                    data-cat-underline
                    d="M198 13 C 150 3, 70 3, 2 12"
                    pathLength={1}
                    strokeDasharray="1"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h2>

            <p
              data-cat-sub
              className="mt-4 max-w-lg text-sm leading-7 text-text-secondary sm:text-base sm:leading-8"
            >
              از سوتین تا لباس شب؛ همه‌چیز برای یک استایل کامل. کالکشن
              موردعلاقه‌تان را انتخاب کنید و مستقیم به دنیای آن بروید.
            </p>
          </div>

          <Link
            data-cat-cta
            href={"/products" as Route}
            className="group inline-flex shrink-0 items-center gap-3 rounded-full bg-primary py-2 ps-5 pe-2 text-sm font-bold text-primary-foreground shadow-gold transition-colors hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
          >
            مشاهده همه محصولات
            <span className="grid size-9 place-items-center rounded-full bg-gold text-primary transition-transform duration-500 ease-out-expo group-hover:-rotate-45">
              <ArrowLeft className="size-4" aria-hidden />
            </span>
          </Link>
        </div>

        {/* Rail (mobile/tablet) → bento grid (desktop) */}
        <ul
          ref={rail}
          onScroll={onRailScroll}
          role="list"
          aria-label="دسته‌بندی محصولات"
          className="scrollbar-hide -mx-6 flex snap-x snap-mandatory scroll-px-6 gap-3 overflow-x-auto px-6 pt-1 pb-3 sm:gap-4 lg:mx-0 lg:grid lg:auto-rows-[230px] lg:grid-cols-4 lg:snap-none lg:overflow-visible lg:px-0 lg:pt-0 lg:pb-0 xl:auto-rows-[260px]"
        >
          {categories.map((category, i) => {
            const span = spans[i] ?? "base";
            const isHero = span === "hero";
            const isWide = span === "wide" || span === "full";
            const chips = category.children.slice(0, isHero ? 5 : 3);
            const href = `/products?category=${category.slug}` as Route;

            return (
              <li
                key={category.id}
                data-cat-card
                className={cn(
                  "group/card relative aspect-[3/4] w-[62%] shrink-0 snap-start [perspective:1100px] sm:w-[40%] md:w-[30%] lg:aspect-auto lg:w-auto",
                  SPAN_CLASS[span],
                )}
              >
                <div
                  data-cat-inner
                  className="relative h-full overflow-hidden rounded-[1.75rem] bg-primary shadow-soft ring-1 ring-primary/10 transition-shadow duration-500 group-hover/card:shadow-[0_32px_60px_-28px_rgb(80_41_9/0.6)]"
                >
                  {/* Media (oversized so the parallax never shows edges) */}
                  <div data-cat-media className="absolute -inset-[6%]">
                    <Image
                      src={category.image}
                      alt=""
                      fill
                      sizes={
                        isHero || isWide
                          ? "(max-width: 1024px) 62vw, 50vw"
                          : "(max-width: 640px) 62vw, (max-width: 1024px) 40vw, 25vw"
                      }
                      priority={isHero}
                      className="object-cover object-[center_30%] transition-transform duration-[1400ms] ease-out-expo group-hover/card:scale-[1.08]"
                    />
                  </div>

                  {/* Shading, gold tint and cursor glare */}
                  <div
                    aria-hidden
                    className="absolute inset-0 bg-gradient-to-t from-[#1a0b02]/90 via-[#1a0b02]/25 to-transparent transition-opacity duration-700 group-hover/card:opacity-95"
                  />
                  <div
                    aria-hidden
                    className="absolute inset-0 bg-gradient-to-tr from-transparent via-transparent to-gold/40 opacity-0 mix-blend-soft-light transition-opacity duration-700 group-hover/card:opacity-100"
                  />
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover/card:opacity-100"
                    style={{
                      background:
                        "radial-gradient(circle at var(--mx, 50%) var(--my, 50%), rgb(255 240 220 / 0.28), transparent 50%)",
                    }}
                  />
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-2.5 rounded-[1.4rem] border border-white/0 transition-colors duration-700 group-hover/card:border-white/25"
                  />

                  {/* Whole-card link (chips sit above it) */}
                  <Link
                    href={href}
                    aria-label={`خرید ${category.name}`}
                    className="absolute inset-0 z-[1] rounded-[1.75rem] focus-visible:ring-[3px] focus-visible:ring-gold focus-visible:outline-none focus-visible:ring-inset"
                  />

                  {/* Top row: editorial index + product count */}
                  <div className="pointer-events-none absolute inset-x-0 top-0 z-[2] flex items-start justify-between gap-2 p-4 lg:p-5">
                    <span
                      dir="ltr"
                      aria-hidden
                      className="font-serif text-2xl leading-none font-medium text-white/90 italic lg:text-3xl"
                    >
                      {pad(i + 1)}
                      <span className="ms-1 align-top text-xs text-white/50 not-italic">
                        /{total}
                      </span>
                    </span>
                    {category.productCount > 0 ? (
                      <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white ring-1 ring-white/25 backdrop-blur-md">
                        {formatNumber(category.productCount)} محصول
                      </span>
                    ) : null}
                  </div>

                  {/* Bottom: name, description, sub-categories, arrow */}
                  <div
                    data-cat-content
                    className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] p-4 lg:p-6"
                  >
                    <div className="flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <h3
                          className={cn(
                            "truncate leading-tight font-extrabold text-white",
                            isHero
                              ? "text-xl lg:text-4xl"
                              : isWide
                                ? "text-lg lg:text-3xl"
                                : "text-lg lg:text-2xl",
                          )}
                        >
                          {category.name}
                        </h3>
                        {category.description && (isHero || isWide) ? (
                          <p className="mt-2 hidden max-w-md text-sm leading-6 text-white/75 lg:line-clamp-2">
                            {category.description}
                          </p>
                        ) : null}
                      </div>
                      <span
                        aria-hidden
                        className={cn(
                          "grid shrink-0 place-items-center rounded-full bg-white/15 text-white ring-1 ring-white/30 backdrop-blur-md transition-all duration-500 ease-out-expo group-hover/card:bg-gold group-hover/card:text-primary group-hover/card:ring-gold",
                          isHero ? "size-10 lg:size-14" : "size-10 lg:size-11",
                        )}
                      >
                        <ArrowUpLeft className="size-4 transition-transform duration-500 ease-out-expo group-hover/card:scale-125 lg:size-5" />
                      </span>
                    </div>

                    {chips.length > 0 ? (
                      <div
                        className={cn(
                          "hidden lg:grid",
                          isHero
                            ? "grid-rows-[1fr]"
                            : "grid-rows-[0fr] transition-[grid-template-rows] duration-500 ease-out-expo group-focus-within/card:grid-rows-[1fr] group-hover/card:grid-rows-[1fr]",
                        )}
                      >
                        <div className="min-h-0 overflow-hidden">
                          <ul
                            aria-label={`زیردسته‌های ${category.name}`}
                            className="flex flex-wrap gap-1.5 pt-3.5"
                          >
                            {chips.map((child, ci) => (
                              <li
                                key={child.id}
                                className={cn(
                                  !isHero &&
                                    "translate-y-3 opacity-0 transition-all duration-500 ease-out-expo group-focus-within/card:translate-y-0 group-focus-within/card:opacity-100 group-hover/card:translate-y-0 group-hover/card:opacity-100",
                                )}
                                style={!isHero ? { transitionDelay: `${80 + ci * 60}ms` } : undefined}
                              >
                                <Link
                                  href={`/products?category=${child.slug}` as Route}
                                  className="pointer-events-auto inline-flex items-center rounded-full bg-white/12 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/25 backdrop-blur-md transition-colors hover:bg-white hover:text-primary focus-visible:bg-white focus-visible:text-primary focus-visible:outline-none"
                                >
                                  {child.name}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        {/* Swipe progress (mobile/tablet only) */}
        <div className="mx-auto mt-4 h-[3px] w-28 overflow-hidden rounded-full bg-border/70 lg:hidden" aria-hidden>
          <div
            ref={progress}
            className="h-full origin-right scale-x-[0.4] rounded-full bg-gradient-to-l from-gold-dark to-gold transition-transform duration-200"
          />
        </div>
      </div>
    </section>
  );
}
