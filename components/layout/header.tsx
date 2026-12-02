"use client";

import { Search } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { useNavigation } from "@/components/layout/navigation-provider";
import {
  AccountMenu,
  CartButton,
  WishlistButton,
} from "@/components/navigation/header-actions";
import { HeaderSearch } from "@/components/navigation/header-search";
import { MegaMenu } from "@/components/navigation/mega-menu";
import { useHeaderScroll } from "@/hooks/use-header-scroll";
import { cn } from "@/lib/utils";

type HeaderProps = {
  onOpenSearch: () => void;
  onOpenMenu: () => void;
  onOpenCart: () => void;
};

const ELEVATION = "shadow-[0_10px_30px_-18px_rgb(31_15_4/0.35)]";

/** Row background lives on its own layer so `backdrop-filter` doesn't
 *  become the containing block for anything inside the row. */
function RowBackground({ elevated, className }: { elevated: boolean; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "absolute inset-0 -z-10 border-b border-border/60 bg-surface/95 backdrop-blur-xl backdrop-saturate-150 transition-shadow duration-300",
        elevated && ELEVATION,
        className
      )}
    />
  );
}

/** Always-visible top row; stacks above the sliding row (z-20). */
function MainRow({
  elevated,
  scrolled,
  children,
}: {
  elevated: boolean;
  scrolled: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="pointer-events-auto relative z-20">
      <RowBackground elevated={elevated} className={scrolled ? undefined : "bg-surface"} />
      {children}
    </div>
  );
}

/** Secondary row that slides up behind the main row on scroll-down.
 *  Uses transform only: no layout shift, no scroll-anchoring feedback. */
function SlideRow({
  hidden,
  elevated,
  children,
}: {
  hidden: boolean;
  elevated: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      aria-hidden={hidden || undefined}
      inert={hidden || undefined}
      className={cn(
        "relative z-10 transition-[transform,opacity] duration-300 ease-out",
        hidden
          ? "pointer-events-none -translate-y-full opacity-0"
          : "pointer-events-auto translate-y-0 opacity-100"
      )}
    >
      <RowBackground elevated={elevated} />
      {children}
    </div>
  );
}

function HamburgerIcon() {
  return (
    <span aria-hidden className="flex w-5 flex-col items-start gap-[5px]">
      <span className="h-[2px] w-5 rounded-full bg-current" />
      <span className="h-[2px] w-3.5 rounded-full bg-current transition-all group-hover:w-5" />
      <span className="h-[2px] w-4 rounded-full bg-current transition-all group-hover:w-5" />
    </span>
  );
}

/** Mobile search trigger with a rotating hint built from real categories. */
function MobileSearchTrigger({ onOpen }: { onOpen: () => void }) {
  const { categories } = useNavigation();
  const sample = categories.slice(0, 2).map((c) => c.name);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex h-11 w-full items-center gap-3 rounded-2xl border border-border/80 bg-surface-secondary/60 px-3.5 text-start transition-colors active:bg-surface-secondary"
    >
      <Search className="size-[18px] shrink-0 text-gold-dark" aria-hidden />
      <span className="flex-1 truncate text-[13px] text-text-muted">
        {sample.length > 0
          ? `جستجو در ${sample.join("، ")} و…`
          : "جستجو در محصولات، برندها و دسته‌بندی‌ها…"}
      </span>
    </button>
  );
}

const mobileIconButton =
  "group relative flex size-11 items-center justify-center rounded-xl text-text transition-all hover:bg-surface-secondary active:scale-95";

/**
 * Storefront header.
 * Desktop: logo · inline live search · account / wishlist / cart, with the
 * mega-menu nav row below. Mobile: menu · logo · account / cart, with a
 * search bar row. Secondary rows tuck away on scroll-down and return on
 * scroll-up; the bar gains elevation once the page is scrolled.
 */
export function Header({ onOpenSearch, onOpenMenu, onOpenCart }: HeaderProps) {
  const { scrolled, condensed } = useHeaderScroll();

  // Layout note: the header's in-flow height never changes. The secondary
  // row is hidden with a transform (sliding up behind the main row), so the
  // page below never shifts. Changing the height here caused a feedback
  // loop: content jumped → scroll anchoring moved scrollY back above the
  // threshold → the row re-opened → repeat (visible flicker).
  return (
    <header className="pointer-events-none sticky top-0 z-40">
      {/* ---------------- Desktop ---------------- */}
      <div className="hidden lg:block">
        <MainRow elevated={condensed} scrolled={scrolled}>
          <div className="mx-auto flex h-[76px] max-w-7xl items-center gap-8 px-6">
            <Logo size="md" className="shrink-0" />

            <HeaderSearch className="max-w-[640px] flex-1" />

            <div className="ms-auto flex shrink-0 items-center gap-1.5">
              <AccountMenu />
              <WishlistButton />
              <span aria-hidden className="mx-1.5 h-7 w-px bg-border" />
              <CartButton onOpenCart={onOpenCart} />
            </div>
          </div>
        </MainRow>

        <SlideRow hidden={condensed} elevated={scrolled && !condensed}>
          <MegaMenu collapsed={condensed} />
        </SlideRow>
      </div>

      {/* ---------------- Mobile / tablet ---------------- */}
      <div className="lg:hidden">
        <MainRow elevated={condensed} scrolled={scrolled}>
        <div className="relative flex h-[60px] items-center justify-between px-2.5 sm:px-4">
          <div className="flex items-center">
            <button
              type="button"
              aria-label="باز کردن منو"
              onClick={onOpenMenu}
              className={mobileIconButton}
            >
              <HamburgerIcon />
            </button>
            <button
              type="button"
              aria-label="جستجو"
              onClick={onOpenSearch}
              tabIndex={condensed ? 0 : -1}
              className={cn(
                mobileIconButton,
                "transition-all duration-300",
                condensed ? "scale-100 opacity-100" : "pointer-events-none scale-75 opacity-0"
              )}
            >
              <Search className="size-[21px]" />
            </button>
          </div>

          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="pointer-events-auto">
              <Logo size="sm" />
            </div>
          </div>

          <div className="flex items-center">
            <AccountMenu compact />
            <CartButton onOpenCart={onOpenCart} variant="icon" />
          </div>
        </div>
        </MainRow>

        <SlideRow hidden={condensed} elevated={scrolled && !condensed}>
          <div className="px-3 pt-0.5 pb-3 sm:px-4">
            <MobileSearchTrigger onOpen={onOpenSearch} />
          </div>
        </SlideRow>
      </div>
    </header>
  );
}
