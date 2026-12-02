"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowLeft, Loader2, Search, X } from "lucide-react";

import { useNavigation } from "@/components/layout/navigation-provider";
import { PageScrim } from "@/components/navigation/page-scrim";
import {
  SearchKeyboardHints,
  SearchPanel,
  useSearchController,
} from "@/components/navigation/search/search-core";
import { cn } from "@/lib/utils";

export const HEADER_SEARCH_INPUT_ID = "header-search-input";

/** Rotating placeholder hints built from real category names. */
function useRotatingHint(active: boolean) {
  const { categories } = useNavigation();
  const hints =
    categories.length > 0
      ? categories.slice(0, 5).map((c) => `جستجو در ${c.name}…`)
      : ["جستجو در محصولات، برندها و دسته‌بندی‌ها…"];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!active || hints.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % hints.length), 3200);
    return () => window.clearInterval(id);
  }, [active, hints.length]);

  return { hint: hints[index % hints.length], key: index };
}

/**
 * Desktop inline search: a real input in the header with a live
 * suggestions panel (products, categories, brands, recent searches),
 * full keyboard support (↑ ↓ Enter Esc) and combobox semantics.
 */
export function HeaderSearch({ className }: { className?: string }) {
  const id = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);

  const close = () => {
    setOpen(false);
    inputRef.current?.blur();
  };

  const ctl = useSearchController({ idPrefix: id, onNavigate: close, limit: 6 });
  const { hint, key: hintKey } = useRotatingHint(!focused && !ctl.query);

  // Close when the route changes (render-time adjustment).
  const pathname = usePathname();
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setOpen(false);
  }

  // Outside click closes the panel.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!wrapperRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const openPanel = () => {
    ctl.refreshRecents();
    setOpen(true);
  };

  return (
    <>
      <PageScrim open={open} onClick={() => setOpen(false)} />
      {/* z-20: the suggestions panel must layer above the mega-menu row (z-10). */}
      <div ref={wrapperRef} className={cn("relative z-20", className)}>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            ctl.submit();
          }}
          className={cn(
            "group relative flex h-12 items-center rounded-2xl border transition-all duration-300",
            open
              ? "border-gold-dark/70 bg-surface shadow-[0_0_0_4px_rgb(215_172_118/0.18),var(--shadow-soft-lg)]"
              : "border-border/80 bg-surface-secondary/55 hover:border-gold/70 hover:bg-surface"
          )}
        >
          <Search
            aria-hidden
            className={cn(
              "pointer-events-none absolute start-4 size-[18px] transition-colors",
              open ? "text-gold-dark" : "text-text-muted"
            )}
          />

          {/* Animated placeholder (real placeholder kept for a11y) */}
          {!ctl.query ? (
            <span
              key={hintKey}
              aria-hidden
              className="pointer-events-none absolute start-11 end-24 truncate text-sm text-text-muted animate-zivo-fade-up"
            >
              {hint}
            </span>
          ) : null}

          <input
            ref={inputRef}
            id={HEADER_SEARCH_INPUT_ID}
            type="search"
            value={ctl.query}
            onChange={(e) => {
              ctl.setQuery(e.target.value);
              if (!open) setOpen(true);
            }}
            onFocus={() => {
              setFocused(true);
              openPanel();
            }}
            onBlur={() => setFocused(false)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                if (ctl.query) ctl.setQuery("");
                else close();
                return;
              }
              if (!open) setOpen(true);
              ctl.onKeyDown(e);
            }}
            role="combobox"
            aria-expanded={open}
            aria-controls={ctl.listboxId}
            aria-activedescendant={open ? ctl.activeId : undefined}
            aria-autocomplete="list"
            aria-label="جستجو در فروشگاه"
            placeholder=" "
            autoComplete="off"
            enterKeyHint="search"
            spellCheck={false}
            className="h-full w-full bg-transparent ps-11 pe-24 text-sm text-text outline-none placeholder:text-transparent [&::-webkit-search-cancel-button]:hidden"
          />

          <div className="absolute end-1.5 flex items-center gap-1">
            {ctl.search.loading ? (
              <Loader2 aria-hidden className="size-4 animate-spin text-gold-dark" />
            ) : null}
            {ctl.query ? (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  ctl.setQuery("");
                  inputRef.current?.focus();
                }}
                aria-label="پاک کردن متن جستجو"
                className="flex size-8 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-surface-secondary hover:text-text"
              >
                <X className="size-4" />
              </button>
            ) : (
              <kbd
                aria-hidden
                className={cn(
                  "me-1 hidden h-6 items-center rounded-md border border-border bg-surface px-1.5 font-sans text-[11px] font-medium text-text-muted shadow-[0_1px_0_var(--border)] transition-opacity xl:inline-flex",
                  open && "opacity-0"
                )}
              >
                /
              </kbd>
            )}
            <button
              type="submit"
              aria-label="جستجو"
              className={cn(
                "flex h-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-soft transition-all hover:bg-primary-hover",
                ctl.query ? "w-9 opacity-100" : "w-0 overflow-hidden opacity-0"
              )}
              tabIndex={ctl.query ? 0 : -1}
            >
              <ArrowLeft className="size-4" />
            </button>
          </div>
        </form>

        {/* Suggestions panel */}
        {open ? (
          <div className="absolute top-[calc(100%+10px)] left-1/2 z-10 w-[min(820px,calc(100vw-3rem))] -translate-x-1/2 origin-top animate-in fade-in-0 slide-in-from-top-2 duration-200">
            <div className="overflow-hidden rounded-3xl border border-border/80 bg-surface shadow-[0_24px_60px_-20px_rgb(31_15_4/0.35)]">
              <div className="max-h-[min(70vh,620px)] overflow-y-auto overscroll-contain p-5">
                <SearchPanel ctl={ctl} />
              </div>
              <div className="flex items-center justify-between border-t border-border bg-surface-secondary/40 px-5 py-2.5">
                <SearchKeyboardHints />
                <span className="text-[11px] text-text-muted">جستجوی هوشمند زیوو</span>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}
