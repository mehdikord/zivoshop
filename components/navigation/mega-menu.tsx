"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Route } from "next";
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  Flame,
  Headset,
  LayoutGrid,
  Percent,
  Sparkles,
} from "lucide-react";

import { useNavigation } from "@/components/layout/navigation-provider";
import { PageScrim } from "@/components/navigation/page-scrim";
import { catalogHref, type NavCategory } from "@/lib/navigation-defs";
import { toEnglishDigits } from "@/lib/utils";
import { cn } from "@/lib/utils";

const OPEN_DELAY_MS = 90;
const CLOSE_DELAY_MS = 180;
/** Hover switching inside the category rail is delayed slightly so a
 *  diagonal mouse move toward the content pane doesn't flip categories. */
const RAIL_SWITCH_DELAY_MS = 70;
const DIRECT_CATEGORY_LINKS = 5;

type Panel = { kind: "catalog"; categoryId: string | null } | { kind: "brands" } | null;

/* ------------------------------------------------------------------ */
/* Catalog panel                                                       */
/* ------------------------------------------------------------------ */

function CatalogPanel({
  categories,
  activeId,
  onActiveChange,
  onNavigate,
}: {
  categories: NavCategory[];
  activeId: string | null;
  onActiveChange: (id: string) => void;
  onNavigate: () => void;
}) {
  const { brands } = useNavigation();
  const active = categories.find((c) => c.id === activeId) ?? categories[0];
  const switchTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (switchTimer.current) window.clearTimeout(switchTimer.current);
  }, []);

  if (!active) {
    return (
      <div className="flex flex-col items-center px-6 py-14 text-center">
        <span className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-surface-secondary text-gold-dark">
          <LayoutGrid className="size-7" />
        </span>
        <p className="text-sm font-bold text-text">هنوز دسته‌بندی‌ای ثبت نشده است</p>
        <Link
          href={catalogHref.all as Route}
          onClick={onNavigate}
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          مشاهده همه محصولات
          <ArrowLeft className="size-4" />
        </Link>
      </div>
    );
  }

  const scheduleSwitch = (id: string) => {
    if (switchTimer.current) window.clearTimeout(switchTimer.current);
    switchTimer.current = window.setTimeout(() => onActiveChange(id), RAIL_SWITCH_DELAY_MS);
  };

  return (
    <div className="grid min-h-[380px] grid-cols-[250px_minmax(0,1fr)_280px]">
      {/* Category rail */}
      <ul
        role="menu"
        aria-label="دسته‌بندی‌های اصلی"
        className="space-y-0.5 border-e border-border bg-surface-secondary/45 p-3"
      >
        {categories.map((c) => {
          const isActive = c.id === active.id;
          return (
            <li key={c.id} role="none">
              <Link
                role="menuitem"
                href={catalogHref.category(c.slug) as Route}
                onClick={onNavigate}
                onMouseEnter={() => scheduleSwitch(c.id)}
                onFocus={() => onActiveChange(c.id)}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "group relative flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm transition-all",
                  isActive
                    ? "bg-surface font-bold text-primary shadow-soft"
                    : "font-medium text-text-secondary hover:bg-surface/70 hover:text-text"
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-y-2 start-0 w-[3px] rounded-full bg-gradient-to-b from-gold to-gold-dark transition-opacity",
                    isActive ? "opacity-100" : "opacity-0"
                  )}
                />
                <span className="relative size-9 shrink-0 overflow-hidden rounded-lg bg-surface ring-1 ring-border/70">
                  <Image src={c.image} alt="" fill sizes="36px" className="object-cover" />
                </span>
                <span className="flex-1 truncate">{c.name}</span>
                <ChevronLeft
                  className={cn(
                    "size-4 shrink-0 transition-all",
                    isActive ? "translate-x-0 text-gold-dark opacity-100" : "translate-x-1 opacity-0"
                  )}
                />
              </Link>
            </li>
          );
        })}
      </ul>

      {/* Subcategories */}
      <div key={active.id} className="min-w-0 p-7 animate-zivo-fade-in">
        <div className="mb-5 flex items-end justify-between gap-4 border-b border-dashed border-border pb-4">
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-wide text-gold-dark">دسته‌بندی</p>
            <h3 className="mt-1 text-xl font-extrabold text-text">{active.name}</h3>
            {active.description ? (
              <p className="mt-1 line-clamp-1 text-xs text-text-muted">{active.description}</p>
            ) : null}
          </div>
          <Link
            href={catalogHref.category(active.slug) as Route}
            onClick={onNavigate}
            className="group inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-gold-dark hover:bg-gold-light/30"
          >
            همه‌ی {active.name}
            <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
          </Link>
        </div>

        {active.children.length > 0 ? (
          <ul className="grid grid-cols-2 gap-2 xl:grid-cols-3">
            {active.children.map((sub) => (
              <li key={sub.id}>
                <Link
                  href={catalogHref.category(sub.slug) as Route}
                  onClick={onNavigate}
                  className="group flex items-center gap-3 rounded-2xl border border-transparent p-2 transition-all hover:border-border hover:bg-surface-secondary/50"
                >
                  <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-surface-secondary">
                    <Image
                      src={sub.image}
                      alt=""
                      fill
                      sizes="48px"
                      className="object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-text-secondary transition-colors group-hover:text-primary">
                    {sub.name}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl bg-surface-secondary/50 px-4 py-6 text-center text-sm text-text-muted">
            همه‌ی محصولات این دسته را در صفحه‌ی {active.name} ببینید.
          </p>
        )}

        {brands.length > 0 ? (
          <div className="mt-7">
            <p className="mb-2.5 text-[11px] font-bold tracking-wide text-text-muted">برندهای محبوب</p>
            <div className="flex flex-wrap gap-1.5">
              {brands.slice(0, 6).map((b) => (
                <Link
                  key={b.id}
                  href={catalogHref.brand(b.slug) as Route}
                  onClick={onNavigate}
                  className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-text-secondary transition-colors hover:border-gold-dark hover:text-primary"
                >
                  {b.name}
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* Featured visual */}
      <div className="p-3 ps-0">
        <Link
          key={active.id}
          href={catalogHref.category(active.slug) as Route}
          onClick={onNavigate}
          className="group relative flex h-full min-h-[340px] flex-col justify-end overflow-hidden rounded-2xl bg-primary animate-zivo-fade-in"
        >
          <Image
            src={active.image}
            alt={active.name}
            fill
            sizes="280px"
            className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-110"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-[#1f0f04]/90 via-[#1f0f04]/30 to-transparent" />
          <span className="relative p-5">
            <span className="inline-flex items-center gap-1 rounded-full bg-gold/90 px-2 py-0.5 text-[10px] font-bold text-[#1f0f04]">
              <Sparkles className="size-3" />
              کالکشن ویژه
            </span>
            <span className="mt-2 block text-lg font-extrabold text-white">{active.name}</span>
            <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-gold-light">
              همین حالا ببینید
              <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-1" />
            </span>
          </span>
        </Link>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Brands panel                                                        */
/* ------------------------------------------------------------------ */

function BrandsPanel({ onNavigate }: { onNavigate: () => void }) {
  const { brands } = useNavigation();

  return (
    <div className="p-7">
      <div className="mb-5 flex items-end justify-between">
        <div>
          <p className="text-[11px] font-bold tracking-wide text-gold-dark">برندها</p>
          <h3 className="mt-1 text-xl font-extrabold text-text">برندهای فروشگاه زیوو</h3>
        </div>
        <Link
          href={catalogHref.all as Route}
          onClick={onNavigate}
          className="group inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-gold-dark hover:bg-gold-light/30"
        >
          همه‌ی محصولات
          <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
        </Link>
      </div>

      {brands.length > 0 ? (
        <ul className="grid grid-cols-4 gap-3 xl:grid-cols-6">
          {brands.map((b) => (
            <li key={b.id}>
              <Link
                href={catalogHref.brand(b.slug) as Route}
                onClick={onNavigate}
                className="group flex flex-col items-center gap-2.5 rounded-2xl border border-border bg-surface p-4 text-center transition-all hover:-translate-y-0.5 hover:border-gold-dark hover:shadow-soft-lg"
              >
                <span className="relative flex size-14 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-gold-light/80 to-gold/40 text-lg font-extrabold text-primary ring-4 ring-surface-secondary">
                  {b.logo ? (
                    <Image src={b.logo} alt="" fill sizes="56px" className="object-contain p-2" />
                  ) : (
                    b.name.slice(0, 1)
                  )}
                </span>
                <span className="line-clamp-1 text-sm font-semibold text-text transition-colors group-hover:text-primary">
                  {b.name}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl bg-surface-secondary/50 px-4 py-10 text-center text-sm text-text-muted">
          هنوز برندی ثبت نشده است.
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Nav bar                                                             */
/* ------------------------------------------------------------------ */

const navLinkClass =
  "relative flex h-full shrink-0 items-center gap-1.5 whitespace-nowrap px-3 text-[13.5px] font-medium transition-colors after:absolute after:inset-x-3 after:bottom-0 after:h-[2px] after:origin-center after:scale-x-0 after:rounded-full after:bg-gradient-to-l after:from-gold after:to-gold-dark after:transition-transform after:duration-300 hover:text-primary hover:after:scale-x-100";

/**
 * Desktop mega menu: a "دسته‌بندی محصولات" trigger with a two-pane panel
 * (category rail + subcategories + featured visual), direct links for the
 * top categories (hovering previews them in the same panel), a brands
 * panel and quick links. Hover-intent timers, Esc / outside-click close,
 * and full keyboard access via the trigger buttons.
 */
export function MegaMenu({ collapsed = false }: { collapsed?: boolean }) {
  const { categories, supportPhone } = useNavigation();
  const [panel, setPanel] = useState<Panel>(null);

  // The nav row tucks away on scroll-down: never leave a panel floating.
  if (collapsed && panel) setPanel(null);
  const openTimer = useRef<number | null>(null);
  const closeTimer = useRef<number | null>(null);
  const navRef = useRef<HTMLElement>(null);

  const clearTimers = () => {
    if (openTimer.current) window.clearTimeout(openTimer.current);
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    openTimer.current = closeTimer.current = null;
  };

  const openSoon = (next: NonNullable<Panel>) => {
    clearTimers();
    // Already open: switch instantly; otherwise use hover intent.
    if (panel) return setPanel(next);
    openTimer.current = window.setTimeout(() => setPanel(next), OPEN_DELAY_MS);
  };

  const closeSoon = () => {
    clearTimers();
    closeTimer.current = window.setTimeout(() => setPanel(null), CLOSE_DELAY_MS);
  };

  const closeNow = () => {
    clearTimers();
    setPanel(null);
  };

  // Close on route change (render-time adjustment).
  const pathname = usePathname();
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setPanel(null);
  }

  useEffect(() => clearTimers, []);

  useEffect(() => {
    if (!panel) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPanel(null);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setPanel(null);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [panel]);

  const catalogOpen = panel?.kind === "catalog";
  const brandsOpen = panel?.kind === "brands";
  const activeCategoryId = catalogOpen ? panel.categoryId : null;
  const phoneDigits = toEnglishDigits(supportPhone).replace(/[^\d+]/g, "");

  return (
    <>
      <PageScrim open={!!panel} onClick={closeNow} />
      <nav
        ref={navRef}
        aria-label="منوی اصلی فروشگاه"
        onMouseLeave={closeSoon}
        onMouseEnter={() => closeTimer.current && window.clearTimeout(closeTimer.current)}
        className="relative z-10"
      >
        <div className="mx-auto flex h-12 max-w-7xl items-stretch gap-1 px-6">
          {/* All categories trigger */}
          <div className="flex items-center py-1.5 pe-2">
            <button
              type="button"
              aria-expanded={catalogOpen}
              aria-haspopup="true"
              onMouseEnter={() => openSoon({ kind: "catalog", categoryId: activeCategoryId ?? categories[0]?.id ?? null })}
              onClick={() =>
                catalogOpen
                  ? closeNow()
                  : (clearTimers(), setPanel({ kind: "catalog", categoryId: categories[0]?.id ?? null }))
              }
              className={cn(
                "flex h-full items-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-[13.5px] font-bold transition-all",
                catalogOpen
                  ? "bg-primary text-primary-foreground shadow-soft"
                  : "bg-surface-secondary/70 text-text hover:bg-surface-secondary"
              )}
            >
              <LayoutGrid className="size-4" />
              دسته‌بندی محصولات
              <ChevronDown className={cn("size-3.5 transition-transform duration-300", catalogOpen && "rotate-180")} />
            </button>
          </div>

          <span aria-hidden className="my-3.5 w-px bg-border" />

          {/* Direct category links (hover previews in the panel) */}
          {categories.slice(0, DIRECT_CATEGORY_LINKS).map((c, i) => {
            const isActive = catalogOpen && activeCategoryId === c.id;
            return (
              <Link
                key={c.id}
                href={catalogHref.category(c.slug) as Route}
                onMouseEnter={() => openSoon({ kind: "catalog", categoryId: c.id })}
                onClick={closeNow}
                className={cn(
                  navLinkClass,
                  // Fewer direct links on narrower desktops so the row never wraps.
                  i === 3 && "hidden xl:flex",
                  i >= 4 && "hidden 2xl:flex",
                  isActive ? "text-primary after:scale-x-100" : "text-text-secondary"
                )}
              >
                {c.name}
              </Link>
            );
          })}

          <button
            type="button"
            aria-expanded={brandsOpen}
            aria-haspopup="true"
            onMouseEnter={() => openSoon({ kind: "brands" })}
            onClick={() => (brandsOpen ? closeNow() : (clearTimers(), setPanel({ kind: "brands" })))}
            className={cn(navLinkClass, brandsOpen ? "text-primary after:scale-x-100" : "text-text-secondary")}
          >
            برندها
            <ChevronDown className={cn("size-3.5 transition-transform duration-300", brandsOpen && "rotate-180")} />
          </button>

          <Link
            href={catalogHref.newest as Route}
            onMouseEnter={closeSoon}
            onClick={closeNow}
            className={cn(navLinkClass, "text-text-secondary")}
          >
            <Sparkles className="size-3.5 text-gold-dark" />
            جدیدترین‌ها
          </Link>
          <Link
            href={catalogHref.bestsellers as Route}
            onMouseEnter={closeSoon}
            onClick={closeNow}
            className={cn(navLinkClass, "hidden text-text-secondary xl:flex")}
          >
            <Flame className="size-3.5 text-gold-dark" />
            پرفروش‌ها
          </Link>

          {/* End side */}
          <div className="ms-auto flex items-center gap-3 py-2" onMouseEnter={closeSoon}>
            {phoneDigits ? (
              <a
                href={`tel:${phoneDigits}`}
                className="hidden items-center gap-2 whitespace-nowrap text-xs text-text-secondary transition-colors hover:text-primary 2xl:flex"
              >
                <Headset className="size-4 text-gold-dark" />
                پشتیبانی
                <span dir="ltr" className="font-semibold tracking-wide text-text">
                  {supportPhone}
                </span>
              </a>
            ) : null}
            <Link
              href={catalogHref.sale as Route}
              onClick={closeNow}
              className="group relative flex h-full items-center gap-1.5 overflow-hidden whitespace-nowrap rounded-xl bg-gradient-to-l from-[#a06f39] via-[#d7ac76] to-[#a06f39] bg-[length:200%_100%] px-3.5 text-[13px] font-extrabold text-[#2a1406] shadow-[var(--shadow-gold)] transition-[background-position] duration-700 hover:bg-[position:100%_0]"
            >
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-white/80" />
                <span className="relative inline-flex size-2 rounded-full bg-white" />
              </span>
              <Percent className="size-3.5" />
              فروش ویژه
            </Link>
          </div>
        </div>

        {/* Panel */}
        {panel ? (
          <div className="absolute inset-x-0 top-full pt-px">
            <div className="mx-auto max-w-7xl px-6">
              <div
                className="overflow-hidden rounded-b-3xl border border-t-0 border-border/80 bg-surface shadow-[0_30px_70px_-25px_rgb(31_15_4/0.4)] animate-in fade-in-0 slide-in-from-top-1 duration-200"
                onMouseEnter={() => closeTimer.current && window.clearTimeout(closeTimer.current)}
              >
                {catalogOpen ? (
                  <CatalogPanel
                    categories={categories}
                    activeId={activeCategoryId}
                    onActiveChange={(id) => setPanel({ kind: "catalog", categoryId: id })}
                    onNavigate={closeNow}
                  />
                ) : (
                  <BrandsPanel onNavigate={closeNow} />
                )}
              </div>
            </div>
          </div>
        ) : null}
      </nav>
    </>
  );
}
