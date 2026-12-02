/**
 * Shared types for the storefront navigation (header, mega menu, search,
 * mobile drawer). Pure module — safe for Server and Client Components.
 */

export type NavSubcategory = {
  id: string;
  name: string;
  slug: string;
  image: string;
};

export type NavCategory = NavSubcategory & {
  description?: string;
  children: NavSubcategory[];
};

export type NavBrand = {
  id: string;
  name: string;
  slug: string;
  logo: string;
};

export type NavigationData = {
  categories: NavCategory[];
  brands: NavBrand[];
  supportPhone: string;
};

export const EMPTY_NAVIGATION: NavigationData = {
  categories: [],
  brands: [],
  supportPhone: "",
};

/** Compact product row returned by `/api/search` for live suggestions. */
export type SearchSuggestion = {
  id: string;
  name: string;
  slug: string;
  image: string;
  price: number;
  discountPrice: number | null;
  brandName: string;
  categoryName: string;
};

export type SearchSuggestionResponse = {
  items: SearchSuggestion[];
  total: number;
};

/* ------------------------------------------------------------------ */
/* Canonical storefront URLs (must match lib/catalog.ts parsing)       */
/* ------------------------------------------------------------------ */

export const catalogHref = {
  all: "/products",
  newest: "/products?sort=newest",
  bestsellers: "/products?sort=popular",
  sale: "/products?onSale=true",
  category: (slug: string) => `/products?category=${encodeURIComponent(slug)}`,
  brand: (slug: string) => `/products?brands=${encodeURIComponent(slug)}`,
  search: (q: string) => `/products?q=${encodeURIComponent(q)}`,
  product: (slug: string) => `/products/${encodeURIComponent(slug)}`,
} as const;

/** Arabic ي/ك → Persian ی/ک, Persian/Arabic digits → Latin, trimmed. */
export function normalizeSearchQuery(value: string): string {
  return value
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/\s+/g, " ")
    .trim();
}
