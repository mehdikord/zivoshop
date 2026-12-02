"use client";

import { useEffect, useMemo, useState } from "react";
import {
  normalizeSearchQuery,
  type NavBrand,
  type NavSubcategory,
  type SearchSuggestionResponse,
} from "@/lib/navigation-defs";
import { useNavigation } from "@/components/layout/navigation-provider";

const DEBOUNCE_MS = 220;
const MIN_LENGTH = 2;
const EMPTY: SearchSuggestionResponse = { items: [], total: 0 };

// Small in-memory cache so retyping / backspacing is instant.
const responseCache = new Map<string, SearchSuggestionResponse>();

export type SearchState = {
  /** Normalized query actually searched (empty when below MIN_LENGTH). */
  term: string;
  loading: boolean;
  error: boolean;
  products: SearchSuggestionResponse;
  categories: (NavSubcategory & { parentName?: string })[];
  brands: NavBrand[];
};

/**
 * Debounced, abortable live search. Products come from `/api/search`;
 * categories and brands are matched locally against the navigation data
 * already on the page, so they appear immediately while typing.
 */
export function useSearchSuggestions(rawQuery: string, limit = 6): SearchState {
  const { categories, brands } = useNavigation();
  const normalized = normalizeSearchQuery(rawQuery);
  const term = normalized.length >= MIN_LENGTH ? normalized : "";
  const cacheKey = `${limit}:${term.toLowerCase()}`;

  const [result, setResult] = useState<{
    key: string;
    data: SearchSuggestionResponse;
    error: boolean;
  } | null>(null);

  useEffect(() => {
    if (!term || responseCache.has(cacheKey)) return;

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(term)}&limit=${limit}`, {
        signal: controller.signal,
      })
        .then((res) => res.json())
        .then((json) => {
          const data: SearchSuggestionResponse =
            json?.success && json.data ? json.data : EMPTY;
          responseCache.set(cacheKey, data);
          setResult({ key: cacheKey, data, error: !json?.success });
        })
        .catch((err: unknown) => {
          if ((err as Error)?.name === "AbortError") return;
          setResult({ key: cacheKey, data: EMPTY, error: true });
        });
    }, DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [term, cacheKey, limit]);

  const local = useMemo(() => {
    if (!term) return { categories: [], brands: [] };
    const q = term.toLowerCase();
    const matchedCategories: SearchState["categories"] = [];
    for (const top of categories) {
      if (top.name.toLowerCase().includes(q)) matchedCategories.push(top);
      for (const child of top.children) {
        if (child.name.toLowerCase().includes(q)) {
          matchedCategories.push({ ...child, parentName: top.name });
        }
      }
    }
    return {
      categories: matchedCategories.slice(0, 4),
      brands: brands
        .filter((b) => b.name.toLowerCase().includes(q))
        .slice(0, 4),
    };
  }, [term, categories, brands]);

  const cached = term ? responseCache.get(cacheKey) : undefined;
  const fresh = result?.key === cacheKey ? result : null;
  const products = cached ?? fresh?.data ?? EMPTY;
  const loading = !!term && !cached && !fresh;

  return {
    term,
    loading,
    error: fresh?.error ?? false,
    products,
    categories: local.categories,
    brands: local.brands,
  };
}
