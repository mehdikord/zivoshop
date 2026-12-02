import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/site-settings";
import {
  EMPTY_NAVIGATION,
  type NavCategory,
  type NavigationData,
} from "@/lib/navigation-defs";

const PLACEHOLDER = "/images/placeholder.jpg";

/**
 * Everything the storefront header needs, read once on the server so the
 * mega menu, mobile drawer and search share one payload and the nav links
 * are part of the first HTML paint. Never throws: the header must render
 * (empty) even when the database is unavailable.
 */
export const getNavigationData = cache(async (): Promise<NavigationData> => {
  try {
    const [categories, brands, settings] = await Promise.all([
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          name: true,
          slug: true,
          image: true,
          description: true,
          parentId: true,
        },
      }),
      prisma.brand.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        select: { id: true, name: true, slug: true, logo: true },
      }),
      getSiteSettings().catch(() => null),
    ]);

    const byParent = new Map<string, NavCategory["children"]>();
    for (const c of categories) {
      if (c.parentId === null) continue;
      const key = c.parentId.toString();
      const list = byParent.get(key) ?? [];
      list.push({
        id: c.id.toString(),
        name: c.name,
        slug: c.slug,
        image: c.image || PLACEHOLDER,
      });
      byParent.set(key, list);
    }

    return {
      categories: categories
        .filter((c) => c.parentId === null)
        .map((c) => ({
          id: c.id.toString(),
          name: c.name,
          slug: c.slug,
          image: c.image || PLACEHOLDER,
          description: c.description ?? undefined,
          children: byParent.get(c.id.toString()) ?? [],
        })),
      brands: brands.map((b) => ({
        id: b.id.toString(),
        name: b.name,
        slug: b.slug,
        logo: b.logo ?? "",
      })),
      supportPhone: settings?.contactPhone ?? "",
    };
  } catch (error) {
    console.error("getNavigationData error:", error);
    return EMPTY_NAVIGATION;
  }
});
