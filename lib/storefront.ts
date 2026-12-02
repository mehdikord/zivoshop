import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/prisma/generated/prisma/client";
import type { Brand, Category, Product, ProductAttribute, Review, RichBlock } from "@/types";
import {
  normalizeSearchQuery,
  type SearchSuggestionResponse,
} from "@/lib/navigation-defs";

const ID_ONLY_RE = /^\d+$/;

async function findCategoryBySlugOrId(
  value: string
): Promise<{ id: bigint; name: string } | null> {
  const byId = ID_ONLY_RE.test(value) ? BigInt(value) : null;
  return prisma.category.findFirst({
    where: byId !== null ? { OR: [{ id: byId }, { slug: value }] } : { slug: value },
    select: { id: true, name: true },
  });
}

async function findBrandBySlugOrId(
  value: string
): Promise<{ id: bigint } | null> {
  const byId = ID_ONLY_RE.test(value) ? BigInt(value) : null;
  return prisma.brand.findFirst({
    where: byId !== null ? { OR: [{ id: byId }, { slug: value }] } : { slug: value },
    select: { id: true },
  });
}

function mapReview(r: { id: bigint; rating: number; title: string | null; content: string; verifiedPurchase: boolean; createdAt: Date | null; user: { name: string | null } | null; images: { path: string }[] }): Review {
  return {
    id: r.id.toString(),
    productId: "",
    userName: r.user?.name ?? "کاربر",
    rating: r.rating,
    title: r.title ?? undefined,
    content: r.content,
    date: r.createdAt?.toISOString() ?? "",
    images: r.images.map((i) => i.path),
    verifiedPurchase: r.verifiedPurchase,
  };
}

/**
 * Table detail blocks store `{ headers: string[], rows: string[][] }` as JSON
 * (or a bare `rows` array). Anything malformed yields an empty table, which
 * the UI skips.
 */
function parseTableBlock(content: string | null): Extract<RichBlock, { type: "table" }> {
  const empty = { type: "table" as const, headers: [] as string[], rows: [] as string[][] };
  if (!content) return empty;
  try {
    const parsed: unknown = JSON.parse(content);
    const toRow = (r: unknown) => (Array.isArray(r) ? r.map((c) => String(c ?? "")) : []);
    if (Array.isArray(parsed)) {
      return { ...empty, rows: parsed.map(toRow).filter((r) => r.length > 0) };
    }
    if (parsed && typeof parsed === "object") {
      const obj = parsed as { headers?: unknown; rows?: unknown };
      return {
        type: "table",
        headers: Array.isArray(obj.headers) ? obj.headers.map((h) => String(h ?? "")) : [],
        rows: Array.isArray(obj.rows) ? obj.rows.map(toRow).filter((r) => r.length > 0) : [],
      };
    }
  } catch {
    // fall through
  }
  return empty;
}

/** A product ↔ attribute value link as selected by `productInclude`. */
type AttributeLink = {
  isAvailable: boolean;
  attributeValue: {
    id: bigint;
    name: string;
    hex: string | null;
    sortOrder: number;
    attribute: { id: bigint; name: string; code: string | null; isSelectable: boolean; sortOrder: number };
  };
};

/** Group a product's attribute value links into ordered attributes. */
export function groupProductAttributes(links: AttributeLink[]): ProductAttribute[] {
  type Entry = {
    sort: number;
    id: bigint;
    attr: ProductAttribute;
    values: { sort: number; id: bigint; value: ProductAttribute["values"][number] }[];
  };
  const byAttr = new Map<string, Entry>();
  for (const link of links) {
    const av = link.attributeValue;
    const key = av.attribute.id.toString();
    let entry = byAttr.get(key);
    if (!entry) {
      entry = {
        sort: av.attribute.sortOrder,
        id: av.attribute.id,
        attr: {
          id: key,
          name: av.attribute.name,
          code: av.attribute.code,
          selectable: av.attribute.isSelectable,
          values: [],
        },
        values: [],
      };
      byAttr.set(key, entry);
    }
    entry.values.push({
      sort: av.sortOrder,
      id: av.id,
      value: { id: av.id.toString(), name: av.name, hex: av.hex, available: link.isAvailable },
    });
  }
  const byOrder = (a: { sort: number; id: bigint }, b: { sort: number; id: bigint }) =>
    a.sort - b.sort || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  return [...byAttr.values()].sort(byOrder).map((e) => ({
    ...e.attr,
    values: e.values.sort(byOrder).map((x) => x.value),
  }));
}

export async function mapProduct(p: {
  id: bigint; name: string; slug: string; description: string; price: bigint;
  discountPrice: bigint | null; discountPercent: number | null; stock: number;
  rating: Prisma.Decimal; reviewCount: number; isNew: boolean; isBestseller: boolean;
  status: string; createdAt: Date | null; categoryId: bigint; brandId: bigint;
  category: { id: bigint; name: string; slug: string; image: string | null };
  brand: { id: bigint; name: string; slug: string; logo: string | null };
  images: { path: string; sortOrder: number }[];
  videos: { url: string }[];
  attributeValues: AttributeLink[];
  reviews: { id: bigint; rating: number; title: string | null; content: string; verifiedPurchase: boolean; createdAt: Date | null; user: { name: string | null } | null; images: { path: string }[] }[];
  details: { type: string; content: string | null; src: string | null; alt: string | null; sortOrder: number }[];
}): Promise<Product> {
  const images = p.images
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((img) => img.path);
  const videoPaths = p.videos.map((v) => v.url);
  const attributes = groupProductAttributes(p.attributeValues);
  const reviews = p.reviews.map(mapReview);

  const priceNum = Number(p.price);
  const discountPriceNum = p.discountPrice ? Number(p.discountPrice) : null;
  const ratingNum = Number(p.rating);

  let details: RichBlock[] | undefined;
  if (p.details.length > 0) {
    details = p.details
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((d: { type: string; content: string | null; src: string | null; alt: string | null; sortOrder: number }) => {
        switch (d.type) {
          case "text":
            return { type: "text" as const, text: d.content ?? "" };
          case "heading":
            return { type: "heading" as const, text: d.content ?? "" };
          case "list":
            return { type: "list" as const, items: d.content ? JSON.parse(d.content) : [] };
          case "image":
            return { type: "image" as const, src: d.src ?? "", alt: d.alt ?? "" };
          case "table":
            return parseTableBlock(d.content);
          default:
            return { type: "text" as const, text: d.content ?? "" };
        }
      });
  }

  return {
    id: p.id.toString(),
    name: p.name,
    slug: p.slug,
    category: p.categoryId.toString(),
    brand: p.brandId.toString(),
    categoryName: p.category.name,
    categorySlug: p.category.slug,
    brandName: p.brand.name,
    brandSlug: p.brand.slug,
    description: p.description,
    details: details && details.length > 0 ? details : undefined,
    images: images.length > 0 ? images : ["/images/placeholder.jpg"],
    videos: videoPaths.length > 0 ? videoPaths : undefined,
    attributes,
    price: priceNum,
    discountPrice: discountPriceNum,
    discountPercent: p.discountPercent,
    rating: ratingNum,
    reviewCount: p.reviewCount,
    reviews,
    stock: p.stock,
    status: p.status as Product["status"],
    createdAt: p.createdAt?.toISOString() ?? "",
    isNew: p.isNew,
    isBestseller: p.isBestseller,
  };
}

export const productInclude = {
  category: { select: { id: true, name: true, slug: true, image: true } },
  brand: { select: { id: true, name: true, slug: true, logo: true } },
  images: { select: { path: true, sortOrder: true }, orderBy: { sortOrder: "asc" as const } },
  videos: { select: { url: true } },
  attributeValues: {
    select: {
      isAvailable: true,
      attributeValue: {
        select: {
          id: true,
          name: true,
          hex: true,
          sortOrder: true,
          attribute: { select: { id: true, name: true, code: true, isSelectable: true, sortOrder: true } },
        },
      },
    },
  },
  reviews: {
    where: { isApproved: true },
    include: {
      user: { select: { name: true } },
      images: { select: { path: true } },
    },
    orderBy: { createdAt: "desc" as const },
    take: 20,
  },
  details: { select: { type: true, content: true, src: true, alt: true, sortOrder: true }, orderBy: { sortOrder: "asc" as const } },
} satisfies Prisma.ProductInclude;

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const p = await prisma.product.findUnique({ where: { slug }, include: productInclude });
  return p ? mapProduct(p) : null;
}

export async function getNewestProducts(limit = 8): Promise<Product[]> {
  const items = await prisma.product.findMany({
    where: { status: "active", stock: { gt: 0 } },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: productInclude,
  });
  return Promise.all(items.map(mapProduct));
}

export async function getBestsellerProducts(limit = 8): Promise<Product[]> {
  const items = await prisma.product.findMany({
    where: { status: "active", stock: { gt: 0 }, isBestseller: true },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: productInclude,
  });
  if (items.length >= limit) return Promise.all(items.map(mapProduct));
  const remaining = limit - items.length;
  const extra = await prisma.product.findMany({
    where: { status: "active", stock: { gt: 0 }, id: { notIn: items.map((i) => i.id) } },
    orderBy: { reviewCount: "desc" },
    take: remaining,
    include: productInclude,
  });
  return Promise.all([...items, ...extra].slice(0, limit).map(mapProduct));
}

export async function getDiscountedProducts(limit = 8): Promise<Product[]> {
  const items = await prisma.product.findMany({
    where: { status: "active", stock: { gt: 0 }, discountPrice: { not: null } },
    orderBy: { discountPercent: "desc" },
    take: limit,
    include: productInclude,
  });
  return Promise.all(items.map(mapProduct));
}

/**
 * Real, store-wide numbers for the homepage sale showcase: how many
 * in-stock products are discounted, and the biggest / average discount.
 */
export async function getSaleStats(): Promise<{
  total: number;
  maxPercent: number;
  avgPercent: number;
}> {
  const rows = await prisma.product.findMany({
    where: { status: "active", stock: { gt: 0 }, discountPrice: { not: null } },
    select: { price: true, discountPrice: true, discountPercent: true },
  });
  const percents = rows
    .filter((r) => r.discountPrice !== null && r.discountPrice < r.price)
    .map((r) => r.discountPercent ?? (1 - Number(r.discountPrice) / Number(r.price)) * 100);
  if (percents.length === 0) return { total: 0, maxPercent: 0, avgPercent: 0 };
  return {
    total: percents.length,
    maxPercent: Math.round(Math.max(...percents)),
    avgPercent: Math.round(percents.reduce((sum, p) => sum + p, 0) / percents.length),
  };
}

/**
 * Active, in-stock product count per category id. Mirrors the catalog
 * filter, so a parent's total is its own count plus its direct children.
 */
export async function getCategoryProductCounts(): Promise<Record<string, number>> {
  const rows = await prisma.product.groupBy({
    by: ["categoryId"],
    where: { status: "active", stock: { gt: 0 } },
    _count: { _all: true },
  });
  return Object.fromEntries(rows.map((r) => [r.categoryId.toString(), r._count._all]));
}

export async function searchProducts(query: string, limit = 6): Promise<Product[]> {
  const q = query.trim();
  if (!q) return [];
  const items = await prisma.product.findMany({
    where: {
      status: "active",
      OR: [
        { name: { contains: q } },
        { description: { contains: q } },
        { brand: { name: { contains: q } } },
        { category: { name: { contains: q } } },
      ],
    },
    orderBy: { reviewCount: "desc" },
    take: limit,
    include: productInclude,
  });
  return Promise.all(items.map(mapProduct));
}

/**
 * Lightweight search for the header's live suggestions: only the fields a
 * suggestion row renders, plus the total match count for "see all".
 */
export async function searchProductSuggestions(
  query: string,
  limit = 6
): Promise<SearchSuggestionResponse> {
  const q = normalizeSearchQuery(query);
  if (!q) return { items: [], total: 0 };

  const where: Prisma.ProductWhereInput = {
    status: "active",
    OR: [
      { name: { contains: q } },
      { description: { contains: q } },
      { brand: { name: { contains: q } } },
      { category: { name: { contains: q } } },
    ],
  };

  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: [{ reviewCount: "desc" }, { createdAt: "desc" }],
      take: limit,
      select: {
        id: true,
        name: true,
        slug: true,
        price: true,
        discountPrice: true,
        images: {
          select: { path: true },
          orderBy: { sortOrder: "asc" },
          take: 1,
        },
        brand: { select: { name: true } },
        category: { select: { name: true } },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    total,
    items: rows.map((p) => ({
      id: p.id.toString(),
      name: p.name,
      slug: p.slug,
      image: p.images[0]?.path ?? "/images/placeholder.jpg",
      price: Number(p.price),
      discountPrice: p.discountPrice ? Number(p.discountPrice) : null,
      brandName: p.brand?.name ?? "",
      categoryName: p.category?.name ?? "",
    })),
  };
}

export async function getAllCategories(): Promise<Category[]> {
  const cats = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true, slug: true, image: true, description: true, parentId: true },
  });
  return cats.map((c) => ({
    id: c.id.toString(),
    name: c.name,
    slug: c.slug,
    image: c.image ?? "/images/placeholder.jpg",
    description: c.description ?? undefined,
    parentId: c.parentId?.toString() ?? null,
  }));
}

export async function getAllBrands(): Promise<Brand[]> {
  const b = await prisma.brand.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true, slug: true, logo: true, description: true },
  });
  return b.map((br) => ({
    id: br.id.toString(),
    name: br.name,
    slug: br.slug,
    logo: br.logo ?? "",
    description: br.description ?? undefined,
  }));
}

export async function getAllBanners() {
  const banners = await prisma.banner.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });
  return banners.map((b) => ({
    id: b.id.toString(),
    eyebrow: b.eyebrow,
    title: b.title,
    subtitle: b.subtitle,
    ctaLabel: b.ctaLabel,
    href: b.href,
    image: b.image,
    position: b.position,
    align: b.align,
    sortOrder: b.sortOrder,
    isActive: true,
  }));
}

export async function getAllFeatures() {
  const features = await prisma.feature.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });
  return features.map((f) => ({
    id: f.id.toString(),
    title: f.title,
    description: f.description,
    icon: f.icon,
  }));
}

export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  const sameCategory = await prisma.product.findMany({
    where: { status: "active", stock: { gt: 0 }, categoryId: BigInt(product.category), id: { not: BigInt(product.id) } },
    orderBy: { reviewCount: "desc" },
    take: limit + 2,
    include: productInclude,
  });
  if (sameCategory.length >= limit) return Promise.all(sameCategory.slice(0, limit).map(mapProduct));

  const sameBrand = await prisma.product.findMany({
    where: {
      status: "active", stock: { gt: 0 },
      brandId: BigInt(product.brand), id: { not: BigInt(product.id) },
      categoryId: { not: BigInt(product.category) },
    },
    orderBy: { reviewCount: "desc" },
    take: limit - sameCategory.length + 2,
    include: productInclude,
  });
  const all = [...sameCategory, ...sameBrand.filter((p) => !sameCategory.some((sc) => sc.id === p.id))];
  return Promise.all(all.slice(0, limit).map(mapProduct));
}

export async function getCatalogProducts(params: {
  category?: string; brands?: string[];
  /** Attribute value ids — OR within one attribute, AND across attributes. */
  values?: string[];
  minPrice?: number; maxPrice?: number; onSale?: boolean; minRating?: number;
  keyword?: string; sort?: string; page?: number; pageSize?: number;
}): Promise<{ items: Product[]; total: number; page: number; pageSize: number; totalPages: number }> {
  const { category, brands, values, minPrice, maxPrice, onSale, minRating, keyword, sort, page = 1, pageSize = 12 } = params;

  const where: Prisma.ProductWhereInput = { status: "active", stock: { gt: 0 } };

  if (category) {
    const cat = await findCategoryBySlugOrId(category);
    if (cat) {
      const subCats = await prisma.category.findMany({ where: { parentId: cat.id } });
      const catIds = [cat.id, ...subCats.map((c) => c.id)];
      where.categoryId = { in: catIds };
    }
  }

  if (brands && brands.length > 0) {
    const brandIds: bigint[] = [];
    for (const b of brands) {
      const br = await findBrandBySlugOrId(b);
      if (br) brandIds.push(br.id);
    }
    if (brandIds.length > 0) where.brandId = { in: brandIds };
  }

  const valueIds = (values ?? []).filter((v) => ID_ONLY_RE.test(v)).map((v) => BigInt(v));
  if (valueIds.length > 0) {
    const picked = await prisma.attributeValue.findMany({
      where: { id: { in: valueIds } },
      select: { id: true, attributeId: true },
    });
    const byAttribute = new Map<string, bigint[]>();
    for (const v of picked) {
      const key = v.attributeId.toString();
      byAttribute.set(key, [...(byAttribute.get(key) ?? []), v.id]);
    }
    if (byAttribute.size > 0) {
      where.AND = [...byAttribute.values()].map((ids) => ({
        attributeValues: { some: { attributeValueId: { in: ids }, isAvailable: true } },
      }));
    }
  }

  if (minPrice || maxPrice) {
    where.price = {};
    if (minPrice) where.price.gte = BigInt(minPrice);
    if (maxPrice) where.price.lte = BigInt(maxPrice);
  }

  if (onSale) {
    where.discountPrice = { not: null };
  }

  if (minRating) {
    where.rating = { gte: minRating };
  }

  if (keyword) {
    where.OR = [
      { name: { contains: keyword } },
      { description: { contains: keyword } },
      { brand: { name: { contains: keyword } } },
      { category: { name: { contains: keyword } } },
    ];
  }

  let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: "desc" };
  if (sort === "popular") orderBy = { reviewCount: "desc" };
  else if (sort === "newest") orderBy = { createdAt: "desc" };
  else if (sort === "cheapest") orderBy = { price: "asc" };
  else if (sort === "expensive") orderBy = { price: "desc" };
  else if (sort === "top_rated") orderBy = { rating: "desc" };

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: productInclude,
    }),
    prisma.product.count({ where }),
  ]);

  return {
    items: await Promise.all(items.map(mapProduct)),
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getProductSlugs(): Promise<string[]> {
  const items = await prisma.product.findMany({
    where: { status: "active" },
    select: { slug: true },
  });
  return items.map((i) => i.slug);
}

export async function getCatalogFacets(categoryId?: string) {
  const baseWhere: Prisma.ProductWhereInput = { status: "active", stock: { gt: 0 } };

  if (categoryId) {
    const cat = await findCategoryBySlugOrId(categoryId);
    if (cat) {
      const subCats = await prisma.category.findMany({ where: { parentId: cat.id } });
      baseWhere.categoryId = { in: [cat.id, ...subCats.map((c) => c.id)] };
    }
  }

  const [categories, brands, attributes, priceAgg] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true, products: { some: baseWhere } },
      select: { id: true, name: true, slug: true, description: true, _count: { select: { products: { where: baseWhere } } } },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.brand.findMany({
      where: { isActive: true, products: { some: baseWhere } },
      select: { id: true, name: true, slug: true, logo: true, _count: { select: { products: { where: baseWhere } } } },
      orderBy: { name: "asc" },
    }),
    prisma.attribute.findMany({
      where: { isFilterable: true },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      select: {
        id: true,
        name: true,
        code: true,
        values: {
          where: { products: { some: { isAvailable: true, product: baseWhere } } },
          orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
          select: {
            id: true,
            name: true,
            hex: true,
            _count: { select: { products: { where: { isAvailable: true, product: baseWhere } } } },
          },
        },
      },
    }),
    prisma.product.aggregate({ where: baseWhere, _min: { price: true }, _max: { price: true } }),
  ]);

  return {
    categories: categories.map((c) => ({ id: c.id.toString(), name: c.name, slug: c.slug, description: c.description ?? "", count: c._count.products })),
    brands: brands.map((b) => ({ id: b.id.toString(), name: b.name, slug: b.slug, logo: b.logo ?? "", count: b._count.products })),
    attributes: attributes
      .filter((a) => a.values.length > 0)
      .map((a) => ({
        id: a.id.toString(),
        name: a.name,
        code: a.code,
        values: a.values.map((v) => ({
          id: v.id.toString(),
          name: v.name,
          hex: v.hex,
          count: v._count.products,
        })),
      })),
    priceRange: { min: Number(priceAgg._min.price ?? 0), max: Number(priceAgg._max.price ?? 0) },
  };
}
