import { getAllCategories, getCategoryProductCounts } from "@/lib/storefront";
import {
  CategoryShowcase,
  type CategoryTile,
} from "@/components/sections/category-showcase";

/**
 * «خرید بر اساس دسته‌بندی» (PRD §13) — server half.
 * Loads the top-level categories with their sub-categories and real
 * product counts, then hands them to the animated client showcase.
 */
export async function CategoryCards() {
  const [allCategories, counts] = await Promise.all([
    getAllCategories(),
    getCategoryProductCounts().catch(() => ({}) as Record<string, number>),
  ]);

  const tiles: CategoryTile[] = allCategories
    .filter((c) => c.parentId === null)
    .map((category) => {
      const children = allCategories.filter((c) => c.parentId === category.id);
      const productCount =
        (counts[category.id] ?? 0) +
        children.reduce((sum, child) => sum + (counts[child.id] ?? 0), 0);

      return {
        id: category.id,
        name: category.name,
        slug: category.slug,
        image: category.image,
        description: category.description ?? null,
        productCount,
        children: children.map(({ id, name, slug }) => ({ id, name, slug })),
      };
    });

  if (tiles.length === 0) return null;

  return <CategoryShowcase categories={tiles} />;
}
