"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { Pause, Play, Quote } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { MaskedWords } from "@/components/sections/masked-words";
import {
  TestimonialAvatar,
  TestimonialCard,
  TestimonialStars,
} from "@/components/sections/testimonial-card";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Testimonial } from "@/lib/testimonials";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** Each marquee copy needs enough cards to be wider than the viewport. */
const MIN_PER_ROW = 6;
const SECONDS_PER_CARD = 7;

function fillRow(items: Testimonial[]): Testimonial[] {
  if (items.length === 0) return items;
  const out: Testimonial[] = [];
  while (out.length < MIN_PER_ROW) out.push(...items);
  return out;
}

/** Track the pointer inside a card for the spotlight glow. */
function onCardPointer(e: React.PointerEvent<HTMLElement>) {
  const card = (e.target as HTMLElement).closest<HTMLElement>("[data-tm-card]");
  if (!card) return;
  const r = card.getBoundingClientRect();
  card.style.setProperty("--tm-x", `${e.clientX - r.left}px`);
  card.style.setProperty("--tm-y", `${e.clientY - r.top}px`);
}

/**
 * «نظرات مشتریان» — homepage wall of love.
 * md+: two endless marquee rows drifting in opposite directions (pause on
 * hover / focus, or with the pause button). Mobile: a swipeable snap rail.
 * Reduced motion: rows become plain horizontal scrollers.
 */
export function TestimonialsShowcase({ items }: { items: Testimonial[] }) {
  const root = useRef<HTMLElement>(null);
  const rail = useRef<HTMLUListElement>(null);
  const tweens = useRef<gsap.core.Tween[]>([]);
  const hovering = useRef(false);
  const [paused, setPaused] = useState(false);
  const [railProgress, setRailProgress] = useState(0);

  const average = useMemo(
    () => Math.round((items.reduce((s, t) => s + t.rating, 0) / Math.max(1, items.length)) * 10) / 10,
    [items],
  );

  const [rowA, rowB] = useMemo(() => {
    if (items.length >= 8) {
      return [items.filter((_, i) => i % 2 === 0), items.filter((_, i) => i % 2 === 1)];
    }
    if (items.length >= 3) return [items, [...items].reverse()];
    return [items, []];
  }, [items]);

  /* Smoothly slow the marquee down / back up. */
  const setSpeed = useCallback((speed: number) => {
    tweens.current.forEach((t) => gsap.to(t, { timeScale: speed, duration: 0.6, ease: "power2.out", overwrite: true }));
  }, []);

  const hold = () => {
    hovering.current = true;
    setSpeed(0);
  };
  const release = () => {
    hovering.current = false;
    if (!paused) setSpeed(1);
  };

  const togglePause = () => {
    const next = !paused;
    setPaused(next);
    setSpeed(next || hovering.current ? 0 : 1);
  };

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        /* Heading choreography */
        gsap
          .timeline({
            scrollTrigger: { trigger: el, start: "top 78%", once: true },
            defaults: { ease: "expo.out" },
          })
          .fromTo("[data-tm-kicker]", { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8 })
          .fromTo("[data-word]", { yPercent: 115 }, { yPercent: 0, duration: 1.1, stagger: 0.09 }, "-=0.5")
          .fromTo("[data-tm-fade]", { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, stagger: 0.1 }, "-=0.8")
          .fromTo(
            "[data-tm-summary]",
            { y: 30, scale: 0.94, autoAlpha: 0 },
            { y: 0, scale: 1, autoAlpha: 1, duration: 1.1, clearProps: "transform" },
            "-=0.9",
          );

        /* Average rating counts up (SSR shows the final value) */
        const counter = el.querySelector<HTMLElement>("[data-tm-count]");
        if (counter) {
          const to = Number(counter.dataset.to) || 0;
          const state = { v: 0 };
          counter.textContent = formatNumber(0);
          gsap.to(state, {
            v: to,
            duration: 2,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 75%", once: true },
            onUpdate: () => {
              counter.textContent = formatNumber(Math.round(state.v * 10) / 10);
            },
          });
        }

        /* Quote glyph floats */
        gsap.to("[data-tm-glyph]", { y: -14, rotation: -6, duration: 3.2, ease: "sine.inOut", yoyo: true, repeat: -1 });

        /* Rows glide in from opposite sides */
        gsap.utils.toArray<HTMLElement>("[data-tm-row]").forEach((row, i) => {
          gsap.fromTo(
            row,
            { x: i % 2 ? -120 : 120, autoAlpha: 0 },
            {
              x: 0,
              autoAlpha: 1,
              duration: 1.4,
              ease: "expo.out",
              clearProps: "transform",
              scrollTrigger: { trigger: row, start: "top 92%", once: true },
            },
          );
        });

        /* Endless marquee: each track holds two identical copies; moving it by
           half its width loops seamlessly. Tracks are dir=ltr so the maths
           doesn't depend on the page direction. */
        tweens.current = gsap.utils.toArray<HTMLElement>("[data-tm-track]").map((track) => {
          const reverse = track.dataset.dir === "reverse";
          const count = Number(track.dataset.count) || MIN_PER_ROW;
          return gsap.fromTo(
            track,
            { xPercent: reverse ? -50 : 0 },
            { xPercent: reverse ? 0 : -50, duration: count * SECONDS_PER_CARD, ease: "none", repeat: -1 },
          );
        });

        // Don't spend frames on an off-screen marquee.
        const visibility = ScrollTrigger.create({
          trigger: el,
          start: "top bottom",
          end: "bottom top",
          onToggle: (self) => tweens.current.forEach((t) => (self.isActive ? t.resume() : t.pause())),
        });

        return () => {
          visibility.kill();
          tweens.current = [];
          // Put the real average back if this media condition is reverted.
          if (counter) counter.textContent = formatNumber(Number(counter.dataset.to) || 0);
        };
      });

      return () => mm.revert();
    },
    { scope: root },
  );

  const onRailScroll = () => {
    const r = rail.current;
    if (!r) return;
    const max = r.scrollWidth - r.clientWidth;
    // RTL: scrollLeft runs from 0 to -max.
    setRailProgress(max > 0 ? Math.min(1, Math.abs(r.scrollLeft) / max) : 0);
  };

  return (
    <section
      id="testimonials"
      ref={root}
      aria-labelledby="testimonials-title"
      className="relative isolate overflow-hidden py-14 lg:py-20"
    >
      {/* Ambient background */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-background via-surface-secondary/45 to-background" />
      <div aria-hidden className="absolute -top-32 left-1/2 -z-10 size-[560px] -translate-x-1/2 rounded-full bg-gold-light/30 blur-3xl" />
      <div aria-hidden className="absolute -right-40 bottom-0 -z-10 size-[420px] rounded-full bg-gold/10 blur-3xl" />

      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="relative max-w-2xl">
            <Quote
              data-tm-glyph
              aria-hidden
              className="pointer-events-none absolute -top-8 -right-3 size-24 -scale-x-100 fill-gold/10 text-gold/20 sm:-top-10 sm:size-28"
            />
            <p data-tm-kicker className="relative font-serif text-xl text-gold-dark italic sm:text-2xl">
              <span dir="ltr">Testimonials</span>
            </p>
            <h2
              id="testimonials-title"
              className="relative mt-2 text-[2rem] leading-tight font-black text-primary sm:text-4xl lg:text-5xl"
            >
              <MaskedWords text="نظرات مشتریان" />{" "}
              <MaskedWords text="زیوو" className="text-shimmer-gold" />
            </h2>
            <p data-tm-fade className="relative mt-4 max-w-xl text-sm leading-7 text-text-secondary sm:text-base sm:leading-8">
              تجربه واقعی خریداران زیوو؛ از کیفیت و راحتی محصولات تا بسته‌بندی، ارسال و پشتیبانی.
            </p>
          </div>

          {/* Rating summary */}
          <div
            data-tm-summary
            className="relative flex items-center gap-4 self-start overflow-hidden rounded-[1.75rem] bg-[#1c0e05] p-3.5 pe-6 text-white shadow-[0_28px_60px_-30px_rgb(28_14_5/0.85)] ring-1 ring-white/10 sm:gap-5 lg:self-auto"
          >
            <div aria-hidden className="absolute -top-14 -left-10 size-40 rounded-full bg-gold/30 blur-3xl" />
            <div className="relative grid size-[4.6rem] shrink-0 place-items-center rounded-2xl bg-white/[0.07] ring-1 ring-white/15 sm:size-20">
              <span className="text-center">
                <span data-tm-count data-to={average} className="block text-3xl leading-none font-black text-gold-light sm:text-[2.1rem]">
                  {formatNumber(average)}
                </span>
                <span className="mt-1 block text-[10px] font-semibold text-white/55">از ۵</span>
              </span>
            </div>
            <div className="relative">
              <TestimonialStars rating={average} tone="light" />
              <p className="mt-1.5 text-sm font-extrabold text-white">رضایت مشتریان</p>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="flex -space-x-2 space-x-reverse" aria-hidden>
                  {items.slice(0, 4).map((t) => (
                    <TestimonialAvatar key={t.id} name={t.name} avatar={t.avatar} className="size-7 text-[11px] ring-2 ring-[#1c0e05]" />
                  ))}
                </span>
                <span className="text-xs text-white/60">{formatNumber(items.length)} نظر ثبت‌شده</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ---------------- Marquee rows (md+) ---------------- */}
      <div className="relative mt-12 hidden md:block">
        <div
          className="space-y-5 [mask-image:linear-gradient(to_right,transparent,black_7%,black_93%,transparent)]"
          onPointerEnter={hold}
          onPointerLeave={release}
          onFocusCapture={hold}
          onBlurCapture={release}
          onPointerMove={onCardPointer}
        >
          {[rowA, rowB].map((row, i) =>
            row.length === 0 ? null : (
              // The row itself is LTR: in an RTL box a wider-than-viewport track
              // would hang off the right edge and the loop maths would break.
              <div key={i} data-tm-row dir="ltr" className="scrollbar-hide overflow-hidden motion-reduce:overflow-x-auto">
                <div
                  data-tm-track
                  data-dir={i % 2 ? "reverse" : "forward"}
                  data-count={fillRow(row).length}
                  className="flex w-max py-3"
                >
                  {[0, 1].map((copy) => (
                    <ul
                      key={copy}
                      aria-hidden={copy === 1 || undefined}
                      className={cn("flex gap-5 pe-5", copy === 1 && "motion-reduce:hidden")}
                    >
                      {fillRow(row).map((t, j) => (
                        <li key={`${t.id}-${j}`} dir="rtl" className="w-[22rem] shrink-0 lg:w-[24rem]">
                          <div data-tm-card className="h-full">
                            <TestimonialCard testimonial={t} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  ))}
                </div>
              </div>
            ),
          )}
        </div>

        <div className="mx-auto mt-6 flex max-w-7xl justify-center px-6 motion-reduce:hidden">
          <button
            type="button"
            onClick={togglePause}
            aria-pressed={paused}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/80 px-4 py-2 text-xs font-semibold text-text-secondary shadow-soft backdrop-blur transition-colors hover:border-gold-dark hover:text-primary focus-visible:ring-2 focus-visible:ring-gold-dark focus-visible:outline-none"
          >
            {paused ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5" aria-hidden />}
            {paused ? "ادامه حرکت نظرات" : "توقف حرکت نظرات"}
          </button>
        </div>
      </div>

      {/* ---------------- Swipe rail (mobile) ---------------- */}
      <div className="mt-9 md:hidden">
        <ul
          ref={rail}
          onScroll={onRailScroll}
          onPointerMove={onCardPointer}
          className="scrollbar-hide flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-3"
          aria-label="نظرات مشتریان"
        >
          {items.map((t) => (
            <li key={t.id} className="w-[84vw] max-w-[22rem] shrink-0 snap-center">
              <div data-tm-card className="h-full">
                <TestimonialCard testimonial={t} className="hover:translate-y-0" />
              </div>
            </li>
          ))}
        </ul>
        {items.length > 1 ? (
          <div className="mx-auto mt-4 h-1 w-28 overflow-hidden rounded-full bg-border/70" aria-hidden>
            <div
              className="h-full origin-right rounded-full bg-gradient-to-l from-gold-dark to-gold transition-transform duration-200"
              style={{ transform: `scaleX(${Math.max(0.12, railProgress)})` }}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
