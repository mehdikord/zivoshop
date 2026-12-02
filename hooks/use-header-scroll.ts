"use client";

import { useEffect, useState } from "react";

/**
 * Header scroll state:
 * - `scrolled`: page is scrolled past the top (adds elevation).
 * - `condensed`: user is scrolling down past `threshold` — secondary rows
 *   (desktop nav / mobile search) tuck away; they return on scroll up.
 */
export function useHeaderScroll(threshold = 160) {
  const [state, setState] = useState({ scrolled: false, condensed: false });

  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;

    const update = () => {
      ticking = false;
      const y = window.scrollY;
      const delta = y - lastY;
      // Ignore tiny jitter (trackpads, iOS bounce).
      if (Math.abs(delta) < 6 && y > 0) return;

      setState((prev) => {
        const scrolled = y > 4;
        const condensed =
          y <= threshold ? false : delta > 0 ? true : delta < 0 ? false : prev.condensed;
        return prev.scrolled === scrolled && prev.condensed === condensed
          ? prev
          : { scrolled, condensed };
      });
      lastY = y;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [threshold]);

  return state;
}
