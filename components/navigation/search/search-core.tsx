"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Route } from "next";
import {
  ArrowLeft,
  ArrowUpLeft,
  Clock3,
  CornerDownLeft,
  FolderOpen,
  SearchX,
  Sparkles,
  Tag,
  X,
} from "lucide-react";

import { useNavigation } from "@/components/layout/navigation-provider";
import { useSearchSuggestions, type SearchState } from "@/hooks/use-search-suggestions";
import { catalogHref, normalizeSearchQuery } from "@/lib/navigation-defs";
import { formatNumber, formatPercent } from "@/lib/format";
import {
  addRecentSearch,
  clearRecentSearches,
  getRecentSearches,
  removeRecentSearch,
} from "@/lib/recent-search";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Controller                                                          */
/* ------------------------------------------------------------------ */

type SearchOption = {
  id: string;
  href: string;
  /** Term to store in "recent searches" when this option is chosen. */
  remember?: string;
};

export type SearchController = ReturnType<typeof useSearchController>;

/**
 * State + keyboard model shared by the desktop inline search and the
 * mobile full-screen search. Options are registered in render order so
 * Arrow keys walk them exactly as they appear on screen.
 */
export function useSearchController({
  idPrefix,
  onNavigate,
  limit = 6,
}: {
  idPrefix: string;
  onNavigate?: () => void;
  limit?: number;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [recents, setRecents] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const search = useSearchSuggestions(query, limit);
  const { categories, brands } = useNavigation();

  const refreshRecents = useCallback(() => setRecents(getRecentSearches()), []);

  const options = useMemo<SearchOption[]>(() => {
    const list: SearchOption[] = [];
    if (!search.term) {
      recents.forEach((r) =>
        list.push({ id: `recent-${r}`, href: catalogHref.search(r), remember: r })
      );
      categories.slice(0, 6).forEach((c) =>
        list.push({ id: `cat-${c.id}`, href: catalogHref.category(c.slug) })
      );
      brands.slice(0, 8).forEach((b) =>
        list.push({ id: `brand-${b.id}`, href: catalogHref.brand(b.slug) })
      );
      return list;
    }
    search.products.items.forEach((p) =>
      list.push({ id: `p-${p.id}`, href: catalogHref.product(p.slug), remember: search.term })
    );
    search.categories.forEach((c) =>
      list.push({ id: `cat-${c.id}`, href: catalogHref.category(c.slug) })
    );
    search.brands.forEach((b) =>
      list.push({ id: `brand-${b.id}`, href: catalogHref.brand(b.slug) })
    );
    list.push({ id: "all", href: catalogHref.search(search.term), remember: search.term });
    return list;
  }, [search, recents, categories, brands]);

  // Reset the highlighted option whenever the option list changes shape.
  const optionsKey = options.map((o) => o.id).join("|");
  const [prevKey, setPrevKey] = useState(optionsKey);
  if (prevKey !== optionsKey) {
    setPrevKey(optionsKey);
    setActiveIndex(-1);
  }

  const go = useCallback(
    (href: string, remember?: string) => {
      if (remember) setRecents(addRecentSearch(remember));
      onNavigate?.();
      router.push(href as Route);
    },
    [onNavigate, router]
  );

  const submit = useCallback(() => {
    const active = options[activeIndex];
    if (active) return go(active.href, active.remember);
    const q = normalizeSearchQuery(query);
    if (q) go(catalogHref.search(q), q);
  }, [activeIndex, go, options, query]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!options.length) return;
      e.preventDefault();
      // Cycles through -1 (the input itself) → 0 … n-1 → back to -1.
      const last = options.length - 1;
      setActiveIndex((i) =>
        e.key === "ArrowDown" ? (i >= last ? -1 : i + 1) : i <= -1 ? last : i - 1
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      submit();
    }
  };

  const optionId = (key: string) => `${idPrefix}-opt-${key}`;
  const indexOf = (key: string) => options.findIndex((o) => o.id === key);
  const activeId = options[activeIndex] ? optionId(options[activeIndex].id) : undefined;

  // Keep the highlighted option visible while arrowing through a long list.
  useEffect(() => {
    if (!activeId) return;
    document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);

  return {
    query,
    setQuery,
    search,
    recents,
    setRecents,
    refreshRecents,
    activeIndex,
    setActiveIndex,
    activeId,
    optionId,
    indexOf,
    onKeyDown,
    submit,
    go,
    listboxId: `${idPrefix}-listbox`,
  };
}

/* ------------------------------------------------------------------ */
/* Presentational helpers                                              */
/* ------------------------------------------------------------------ */

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Bolds the parts of `text` that match the search term. */
export function Highlight({ text, term }: { text: string; term: string }) {
  if (!term) return <>{text}</>;
  const parts = text.split(new RegExp(`(${escapeRegExp(term)})`, "gi"));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === term.toLowerCase() ? (
          <mark key={i} className="rounded-[3px] bg-gold-light/70 px-0.5 font-bold text-primary dark:bg-gold/25 dark:text-gold-light">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

function SectionTitle({
  icon: Icon,
  children,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
      <span className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-text-muted">
        <Icon className="size-3.5 text-gold-dark" />
        {children}
      </span>
      {action}
    </div>
  );
}

/** Common props every interactive option row receives. */
function useOptionProps(ctl: SearchController, key: string, href: string, remember?: string) {
  const index = ctl.indexOf(key);
  const active = index !== -1 && index === ctl.activeIndex;
  return {
    active,
    props: {
      id: ctl.optionId(key),
      role: "option" as const,
      "aria-selected": active,
      onMouseEnter: () => ctl.setActiveIndex(index),
      onMouseDown: (e: React.MouseEvent) => e.preventDefault(), // keep input focus
      onClick: () => ctl.go(href, remember),
    },
  };
}

function PriceTag({ price, discountPrice }: { price: number; discountPrice: number | null }) {
  const hasDiscount = discountPrice !== null && discountPrice < price;
  const final = hasDiscount ? discountPrice : price;
  const percent = hasDiscount ? ((price - discountPrice) / price) * 100 : 0;
  return (
    <span className="flex shrink-0 flex-col items-end gap-0.5">
      {hasDiscount ? (
        <span className="flex items-center gap-1.5">
          <span className="text-[11px] text-text-muted line-through decoration-text-muted/60">
            {formatNumber(price)}
          </span>
          <span className="rounded-full bg-destructive px-1.5 text-[10px] leading-4 font-bold text-white">
            {formatPercent(percent)}
          </span>
        </span>
      ) : null}
      <span className="text-sm font-extrabold text-text">
        {formatNumber(final)}
        <span className="ms-1 text-[10px] font-medium text-text-muted">تومان</span>
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Panels                                                              */
/* ------------------------------------------------------------------ */

function IdleView({ ctl, compact }: { ctl: SearchController; compact?: boolean }) {
  const { categories, brands } = useNavigation();

  return (
    <div className="space-y-6">
      {ctl.recents.length > 0 ? (
        <section>
          <SectionTitle
            icon={Clock3}
            action={
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  clearRecentSearches();
                  ctl.setRecents([]);
                }}
                className="text-[11px] font-medium text-text-muted transition-colors hover:text-destructive"
              >
                پاک کردن همه
              </button>
            }
          >
            جستجوهای اخیر
          </SectionTitle>
          <div className="flex flex-wrap gap-2">
            {ctl.recents.map((r) => (
              <RecentChip key={r} ctl={ctl} term={r} />
            ))}
          </div>
        </section>
      ) : null}

      {categories.length > 0 ? (
        <section>
          <SectionTitle icon={Sparkles}>دسته‌بندی‌های پیشنهادی</SectionTitle>
          <div className={cn("grid gap-2", compact ? "grid-cols-3" : "grid-cols-3 sm:grid-cols-6")}>
            {categories.slice(0, 6).map((c) => (
              <CategoryTile key={c.id} ctl={ctl} category={c} />
            ))}
          </div>
        </section>
      ) : null}

      {brands.length > 0 ? (
        <section>
          <SectionTitle icon={Tag}>برندهای محبوب</SectionTitle>
          <div className="flex flex-wrap gap-2">
            {brands.slice(0, 8).map((b) => (
              <BrandChip key={b.id} ctl={ctl} id={b.id} name={b.name} slug={b.slug} />
            ))}
          </div>
        </section>
      ) : null}

      {ctl.recents.length === 0 && categories.length === 0 && brands.length === 0 ? (
        <p className="flex items-center gap-2 px-1 py-4 text-sm text-text-muted">
          <Sparkles className="size-4 text-gold-dark" />
          نام محصول، برند یا دسته‌بندی را تایپ کنید…
        </p>
      ) : null}
    </div>
  );
}

function RecentChip({ ctl, term }: { ctl: SearchController; term: string }) {
  const { active, props } = useOptionProps(ctl, `recent-${term}`, catalogHref.search(term), term);
  return (
    <div
      className={cn(
        "group flex items-center overflow-hidden rounded-full border bg-surface transition-colors",
        active ? "border-gold-dark bg-gold-light/40" : "border-border hover:border-gold-dark"
      )}
    >
      <button type="button" {...props} className="flex items-center gap-1.5 py-1.5 ps-3 pe-1.5 text-xs font-medium text-text-secondary">
        <Clock3 className="size-3 text-text-muted" />
        {term}
      </button>
      <button
        type="button"
        tabIndex={-1}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => ctl.setRecents(removeRecentSearch(term))}
        aria-label={`حذف «${term}» از جستجوهای اخیر`}
        className="flex h-full items-center pe-2.5 ps-0.5 text-text-muted transition-colors hover:text-destructive"
      >
        <X className="size-3" />
      </button>
    </div>
  );
}

function CategoryTile({
  ctl,
  category,
}: {
  ctl: SearchController;
  category: { id: string; name: string; slug: string; image: string };
}) {
  const { active, props } = useOptionProps(ctl, `cat-${category.id}`, catalogHref.category(category.slug));
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "group flex flex-col items-center gap-2 rounded-2xl border p-2 pb-2.5 text-center transition-all",
        active
          ? "border-gold-dark bg-gold-light/30 shadow-soft"
          : "border-transparent bg-surface-secondary/50 hover:border-border hover:bg-surface"
      )}
    >
      <span className="relative block aspect-square w-full overflow-hidden rounded-xl bg-surface-secondary">
        <Image
          src={category.image}
          alt=""
          fill
          sizes="96px"
          className="object-cover transition-transform duration-500 group-hover:scale-110"
        />
      </span>
      <span className="line-clamp-1 text-xs font-semibold text-text">{category.name}</span>
    </button>
  );
}

function BrandChip({
  ctl,
  id,
  name,
  slug,
  term = "",
}: {
  ctl: SearchController;
  id: string;
  name: string;
  slug: string;
  term?: string;
}) {
  const { active, props } = useOptionProps(ctl, `brand-${id}`, catalogHref.brand(slug));
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
        active
          ? "border-gold-dark bg-gold-light/40 text-primary"
          : "border-border bg-surface text-text-secondary hover:border-gold-dark hover:text-primary"
      )}
    >
      <Highlight text={name} term={term} />
    </button>
  );
}

function ResultsView({ ctl, search }: { ctl: SearchController; search: SearchState }) {
  const { products, categories, brands, term } = search;
  const hasAside = categories.length > 0 || brands.length > 0;

  return (
    <div>
      <div className={cn("grid gap-6", hasAside && "md:grid-cols-[minmax(0,1fr)_220px]")}>
        <section className="min-w-0">
          <SectionTitle icon={Sparkles}>
            محصولات
            {products.total > 0 ? (
              <span className="ms-1 rounded-full bg-surface-secondary px-1.5 text-[10px] text-text-secondary">
                {formatNumber(products.total)}
              </span>
            ) : null}
          </SectionTitle>

          {products.items.length > 0 ? (
            <ul className="space-y-1">
              {products.items.map((p) => (
                <ProductRow key={p.id} ctl={ctl} product={p} term={term} />
              ))}
            </ul>
          ) : (
            <p className="rounded-xl bg-surface-secondary/50 px-3 py-4 text-center text-xs text-text-muted">
              محصولی با این عنوان پیدا نشد
            </p>
          )}
        </section>

        {hasAside ? (
          <aside className="space-y-5 md:border-s md:border-border md:ps-5">
            {categories.length > 0 ? (
              <section>
                <SectionTitle icon={FolderOpen}>در دسته‌بندی‌ها</SectionTitle>
                <ul className="space-y-0.5">
                  {categories.map((c) => (
                    <CategoryRow key={c.id} ctl={ctl} category={c} term={term} />
                  ))}
                </ul>
              </section>
            ) : null}
            {brands.length > 0 ? (
              <section>
                <SectionTitle icon={Tag}>برندها</SectionTitle>
                <div className="flex flex-wrap gap-1.5">
                  {brands.map((b) => (
                    <BrandChip key={b.id} ctl={ctl} id={b.id} name={b.name} slug={b.slug} term={term} />
                  ))}
                </div>
              </section>
            ) : null}
          </aside>
        ) : null}
      </div>

      <SeeAllRow ctl={ctl} term={term} total={products.total} />
    </div>
  );
}

function ProductRow({
  ctl,
  product,
  term,
}: {
  ctl: SearchController;
  product: SearchState["products"]["items"][number];
  term: string;
}) {
  const { active, props } = useOptionProps(ctl, `p-${product.id}`, catalogHref.product(product.slug), term);
  const meta = [product.brandName, product.categoryName].filter(Boolean).join(" · ");
  return (
    <li>
      <button
        type="button"
        {...props}
        className={cn(
          "group flex w-full items-center gap-3 rounded-xl p-2 text-start transition-colors",
          active ? "bg-surface-secondary" : "hover:bg-surface-secondary/70"
        )}
      >
        <span className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-surface-secondary ring-1 ring-border/60">
          <Image src={product.image} alt="" fill sizes="56px" className="object-cover" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-1 text-sm font-medium text-text">
            <Highlight text={product.name} term={term} />
          </span>
          {meta ? <span className="mt-0.5 block truncate text-xs text-text-muted">{meta}</span> : null}
        </span>
        <PriceTag price={product.price} discountPrice={product.discountPrice} />
        <ArrowUpLeft
          className={cn(
            "hidden size-4 shrink-0 text-gold-dark transition-opacity sm:block",
            active ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          )}
        />
      </button>
    </li>
  );
}

function CategoryRow({
  ctl,
  category,
  term,
}: {
  ctl: SearchController;
  category: SearchState["categories"][number];
  term: string;
}) {
  const { active, props } = useOptionProps(ctl, `cat-${category.id}`, catalogHref.category(category.slug));
  return (
    <li>
      <button
        type="button"
        {...props}
        className={cn(
          "flex w-full items-center gap-2 rounded-lg px-2 py-2 text-start text-sm transition-colors",
          active ? "bg-surface-secondary text-primary" : "text-text-secondary hover:bg-surface-secondary/70"
        )}
      >
        <FolderOpen className="size-4 shrink-0 text-gold-dark" />
        <span className="min-w-0 truncate">
          <Highlight text={category.name} term={term} />
          {category.parentName ? (
            <span className="text-xs text-text-muted"> در {category.parentName}</span>
          ) : null}
        </span>
      </button>
    </li>
  );
}

function SeeAllRow({ ctl, term, total }: { ctl: SearchController; term: string; total: number }) {
  const { active, props } = useOptionProps(ctl, "all", catalogHref.search(term), term);
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "group mt-4 flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors",
        active
          ? "border-gold-dark bg-gold-light/40 text-primary"
          : "border-border bg-surface-secondary/40 text-text hover:border-gold-dark"
      )}
    >
      <span className="truncate">
        مشاهده {total > 0 ? `همه ${formatNumber(total)} نتیجه` : "نتایج"} برای «
        <span className="text-primary">{term}</span>»
      </span>
      <ArrowLeft className="size-4 shrink-0 text-gold-dark transition-transform group-hover:-translate-x-1" />
    </button>
  );
}

function LoadingView() {
  return (
    <div className="space-y-2" aria-busy="true" aria-label="در حال جستجو">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3 p-2">
          <span className="skeleton-shimmer size-14 shrink-0 rounded-lg bg-surface-secondary" />
          <span className="flex-1 space-y-2">
            <span className="skeleton-shimmer block h-3.5 w-3/5 rounded bg-surface-secondary" />
            <span className="skeleton-shimmer block h-3 w-1/3 rounded bg-surface-secondary" />
          </span>
          <span className="skeleton-shimmer h-4 w-16 rounded bg-surface-secondary" />
        </div>
      ))}
    </div>
  );
}

function EmptyView({ ctl, term }: { ctl: SearchController; term: string }) {
  const { categories } = useNavigation();
  return (
    <div className="flex flex-col items-center px-4 py-8 text-center">
      <span className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-surface-secondary text-gold-dark">
        <SearchX className="size-7" />
      </span>
      <p className="text-sm font-bold text-text">نتیجه‌ای برای «{term}» پیدا نشد</p>
      <p className="mt-1.5 max-w-xs text-xs leading-6 text-text-muted">
        املای کلمه را بررسی کنید، عبارت کوتاه‌تری بنویسید یا از دسته‌بندی‌ها شروع کنید.
      </p>
      {categories.length > 0 ? (
        <div className="mt-5 flex max-w-md flex-wrap justify-center gap-2">
          {categories.slice(0, 6).map((c) => (
            <button
              key={c.id}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => ctl.go(catalogHref.category(c.slug))}
              className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-semibold text-text-secondary transition-colors hover:border-gold-dark hover:text-primary"
            >
              {c.name}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** Body of the suggestions panel (idle / loading / results / empty). */
export function SearchPanel({ ctl, compact }: { ctl: SearchController; compact?: boolean }) {
  const { search } = ctl;
  const hasAny =
    search.products.items.length > 0 || search.categories.length > 0 || search.brands.length > 0;

  return (
    <div id={ctl.listboxId} role="listbox" aria-label="پیشنهادهای جستجو">
      {!search.term ? (
        <IdleView ctl={ctl} compact={compact} />
      ) : search.loading && !hasAny ? (
        <LoadingView />
      ) : !search.loading && !hasAny ? (
        <EmptyView ctl={ctl} term={search.term} />
      ) : (
        <ResultsView ctl={ctl} search={search} />
      )}
    </div>
  );
}

function Key({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-border bg-surface px-1 font-sans text-[10px] text-text-secondary shadow-[0_1px_0_var(--border)]">
      {children}
    </kbd>
  );
}

/** Keyboard hints shown at the bottom of the desktop panel. */
export function SearchKeyboardHints() {
  return (
    <div className="flex items-center gap-4 text-[11px] text-text-muted">
      <span className="flex items-center gap-1.5">
        <Key>↑</Key>
        <Key>↓</Key>
        جابه‌جایی
      </span>
      <span className="flex items-center gap-1.5">
        <Key>
          <CornerDownLeft className="size-3" />
        </Key>
        انتخاب
      </span>
      <span className="flex items-center gap-1.5">
        <Key>Esc</Key>
        بستن
      </span>
    </div>
  );
}
