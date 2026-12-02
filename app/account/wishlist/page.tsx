"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Route } from "next";
import { ArrowLeft, Heart, ShoppingBag } from "lucide-react";
import { ProductCard } from "@/components/product/product-card";
import { AccountWishlistSkeleton } from "@/components/account/account-skeletons";
import { EmptyState } from "@/components/feedback/empty-state";
import { useWishlistStore } from "@/stores/wishlist-store";
import { useHydrated } from "@/hooks/use-hydrated";
import { useStaggerReveal } from "@/hooks/use-stagger-reveal";
import { formatNumber } from "@/lib/format";
import type { Product } from "@/types";

/**
 * Wishlist (PRD §33) — the saved products rendered with the storefront
 * ProductCard, so un-hearting a card removes it from the list in place.
 */
export default function AccountWishlist() {
  const hydrated = useHydrated();
  const productIds = useWishlistStore((s) => s.productIds);
  const root = useRef<HTMLDivElement>(null);
  const [products, setProducts] = useState<Product[]>([]);
  // The id-set whose fetch has finished (found or not).
  const [settledKey, setSettledKey] = useState<string | null>(null);

  // Only fetch ids we don't have yet — removing an item never refetches.
  const missing = productIds.filter((id) => !products.some((p) => p.id === id));
  const missingKey = missing.join(",");
  const loading = !hydrated || (missingKey !== "" && settledKey !== missingKey);

  useEffect(() => {
    if (!hydrated || !missingKey) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/products/ids", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: missingKey.split(",") }),
        });
        const data = await res.json();
        if (!cancelled && data.success) {
          setProducts((prev) => [...prev, ...(data.data as Product[])]);
        }
      } catch {
        // Keep whatever we already have.
      } finally {
        if (!cancelled) setSettledKey(missingKey);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrated, missingKey]);

  useStaggerReveal(root, [loading]);

  if (loading) return <AccountWishlistSkeleton />;

  // Newest saved first, and only those still in the wishlist.
  const visible = [...productIds]
    .reverse()
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => !!p);

  if (visible.length === 0) {
    return (
      <div className="rounded-[1.6rem] bg-surface ring-1 ring-border/60">
        <EmptyState
          icon={Heart}
          title="لیست علاقه‌مندی‌ها خالی است"
          description="روی قلب هر محصول بزنید تا این‌جا برای بعد ذخیره شود."
          action={
            <Link
              href={"/products" as Route}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover"
            >
              <ShoppingBag className="size-4" aria-hidden />
              گشت‌وگذار در فروشگاه
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div ref={root} className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="inline-flex items-center gap-2 text-sm font-semibold text-text-secondary">
          <Heart className="size-4 fill-destructive text-destructive" aria-hidden />
          {formatNumber(visible.length)} محصول ذخیره‌شده
        </p>
        <Link
          href={"/products" as Route}
          className="group inline-flex items-center gap-1 text-xs font-bold text-gold-dark hover:text-primary"
        >
          ادامه خرید
          <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" aria-hidden />
        </Link>
      </div>

      <div role="list" aria-label="علاقه‌مندی‌ها" className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
        {visible.map((product) => (
          <div key={product.id} role="listitem" data-reveal className="min-w-0">
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </div>
  );
}
