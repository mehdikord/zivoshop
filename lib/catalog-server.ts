// Server-only catalog functions - uses Prisma via storefront
import type { CatalogOptions } from "@/lib/catalog";

export type { CatalogOptions };

export async function getCatalogOptions(categoryId?: string): Promise<CatalogOptions> {
  const { getCatalogFacets } = await import("@/lib/storefront");
  return getCatalogFacets(categoryId);
}
