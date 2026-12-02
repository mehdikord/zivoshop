"use client";

import type { RefObject } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { formatNumber } from "@/lib/format";

gsap.registerPlugin(useGSAP);

/**
 * Entrance choreography for account pages: every `[data-reveal]` inside
 * `scope` rises in with a stagger, and every `[data-count="N"]` counts up
 * from zero (Persian digits). Re-runs when `deps` change (e.g. data loaded).
 * Skipped entirely for visitors who prefer reduced motion.
 */
export function useStaggerReveal(
  scope: RefObject<HTMLElement | null>,
  deps: unknown[] = [],
) {
  useGSAP(
    () => {
      if (!scope.current) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const items = gsap.utils.toArray<HTMLElement>("[data-reveal]");
        if (items.length) {
          // fromTo (not from): explicit end values, so elements that carry
          // their own CSS transitions can't make GSAP read a mid-fade value.
          gsap.fromTo(items, { y: 26, autoAlpha: 0 }, {
            y: 0,
            autoAlpha: 1,
            duration: 0.85,
            ease: "expo.out",
            stagger: 0.06,
            clearProps: "transform,opacity,visibility",
          });
        }

        const counters = gsap.utils.toArray<HTMLElement>("[data-count]");
        counters.forEach((el) => {
          const to = Number(el.dataset.count) || 0;
          const state = { v: 0 };
          el.textContent = formatNumber(0);
          gsap.to(state, {
            v: to,
            duration: 1.6,
            ease: "power3.out",
            delay: 0.15,
            onUpdate: () => {
              el.textContent = formatNumber(Math.round(state.v));
            },
          });
        });

        return () =>
          counters.forEach((el) => {
            el.textContent = formatNumber(Number(el.dataset.count) || 0);
          });
      });
      return () => mm.revert();
    },
    { scope, dependencies: deps },
  );
}
