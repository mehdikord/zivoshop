import { getDiscountedProducts, getSaleStats } from "@/lib/storefront";
import { defaultOptions } from "@/lib/attributes";
import {
  SaleShowcase,
  type SaleItem,
  type SaleStats,
} from "@/components/sections/sale-showcase";

/**
 * «محصولات تخفیف‌دار» — server half. Loads the biggest discounts plus
 * real store-wide sale stats, and sends only the fields the animated
 * client showcase needs (no reviews/details payload).
 */
export async function SaleSection({ limit = 10 }: { limit?: number }) {
  let items: SaleItem[] = [];
  let stats: SaleStats = { total: 0, maxPercent: 0, avgPercent: 0 };

  try {
    const [products, saleStats] = await Promise.all([
      getDiscountedProducts(limit),
      getSaleStats(),
    ]);
    stats = saleStats;
    items = products
      .filter((p) => p.discountPrice != null && p.discountPrice < p.price)
      .map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        brand: p.brandName ?? null,
        image: p.images[0] ?? "/images/placeholder.jpg",
        hoverImage: p.images[1] ?? null,
        price: p.price,
        discountPrice: p.discountPrice as number,
        percent: Math.round(
          p.discountPercent ?? (1 - (p.discountPrice as number) / p.price) * 100,
        ),
        stock: p.stock,
        rating: p.rating,
        options: defaultOptions(p),
      }));
  } catch (error) {
    console.error("SaleSection: failed to load discounted products", error);
  }

  if (items.length === 0) return null;

  return <SaleShowcase items={items} stats={stats} />;
}

/** Streaming placeholder with the same footprint as the dark sale panel. */
export function SaleSectionSkeleton() {
  return (
    <section aria-hidden className="py-10 lg:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="h-[640px] animate-pulse rounded-[2rem] bg-[#1c0e05]/90 sm:rounded-[2.5rem] lg:h-[560px]" />
      </div>
    </section>
  );
}
