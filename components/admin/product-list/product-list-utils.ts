export interface ProductRow {
  id: string;
  name: string;
  slug: string;
  price: string;
  discountPrice: string | null;
  discountPercent: number | null;
  stock: number;
  rating: number;
  reviewCount: number;
  status: ProductStatus;
  isNew: boolean;
  isBestseller: boolean;
  sortOrder: number;
  createdAt: string | null;
  updatedAt?: string | null;
  categoryName: string;
  categoryId: string;
  brandName: string;
  brandId: string;
  thumbnail: string | null;
  /** Number of attribute values (رنگ، سایز، ...) linked to the product. */
  attributeValueCount: number;
  imageCount?: number;
  orderCount?: number;
}

export interface ProductStats {
  total: number;
  active: number;
  draft: number;
  archived: number;
  lowStock: number;
  outOfStock: number;
  discounted: number;
  lowStockThreshold: number;
}

export type ProductStatus = "active" | "draft" | "archived";
export type StockFilter = "" | "low" | "out" | "in";
export type FlagFilter = "" | "new" | "bestseller" | "discount";
export type ViewMode = "table" | "grid";

export interface ProductFilters {
  search: string;
  categoryId: string;
  brandId: string;
  status: "" | ProductStatus;
  stock: StockFilter;
  flag: FlagFilter;
  sort: SortKey;
  pageSize: number;
}

export const SORT_OPTIONS = [
  { value: "newest", label: "جدیدترین", sortBy: "createdAt", sortOrder: "desc" },
  { value: "oldest", label: "قدیمی‌ترین", sortBy: "createdAt", sortOrder: "asc" },
  { value: "updated", label: "آخرین ویرایش", sortBy: "updatedAt", sortOrder: "desc" },
  { value: "price-asc", label: "ارزان‌ترین", sortBy: "price", sortOrder: "asc" },
  { value: "price-desc", label: "گران‌ترین", sortBy: "price", sortOrder: "desc" },
  { value: "stock-asc", label: "کمترین موجودی", sortBy: "stock", sortOrder: "asc" },
  { value: "stock-desc", label: "بیشترین موجودی", sortBy: "stock", sortOrder: "desc" },
  { value: "name", label: "نام (الفبا)", sortBy: "name", sortOrder: "asc" },
  { value: "rating", label: "بالاترین امتیاز", sortBy: "rating", sortOrder: "desc" },
  { value: "sort-order", label: "ترتیب نمایش", sortBy: "sortOrder", sortOrder: "asc" },
] as const;

export type SortKey = (typeof SORT_OPTIONS)[number]["value"];

export const DEFAULT_FILTERS: ProductFilters = {
  search: "",
  categoryId: "",
  brandId: "",
  status: "",
  stock: "",
  flag: "",
  sort: "newest",
  pageSize: 12,
};

export const PAGE_SIZES = [12, 24, 48, 96] as const;

export const STATUS_CONFIG: Record<
  ProductStatus,
  { label: string; dot: string; pill: string }
> = {
  active: {
    label: "فعال",
    dot: "bg-success",
    pill: "border-success/25 bg-success-light text-success",
  },
  draft: {
    label: "پیش‌نویس",
    dot: "bg-warning",
    pill: "border-warning/25 bg-warning-light text-warning",
  },
  archived: {
    label: "بایگانی",
    dot: "bg-text-muted",
    pill: "border-border bg-surface-secondary text-text-secondary",
  },
};

export const STOCK_LABELS: Record<Exclude<StockFilter, "">, string> = {
  low: "موجودی کم",
  out: "ناموجود",
  in: "موجود",
};

export const FLAG_LABELS: Record<Exclude<FlagFilter, "">, string> = {
  new: "محصولات جدید",
  bestseller: "پرفروش‌ها",
  discount: "دارای تخفیف",
};

const faNumber = new Intl.NumberFormat("fa-IR");

export function fa(value: number | string): string {
  const n = typeof value === "string" ? Number(value) : value;
  return Number.isFinite(n) ? faNumber.format(n) : String(value);
}

export function formatToman(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return `${faNumber.format(Math.round(n))} تومان`;
}

/** Effective discount percent, preferring the explicit value over the computed one. */
export function discountPercentOf(row: Pick<ProductRow, "price" | "discountPrice" | "discountPercent">): number | null {
  const price = Number(row.price);
  const discount = row.discountPrice ? Number(row.discountPrice) : 0;
  if (!discount || !price || discount >= price) return null;
  return row.discountPercent ?? Math.round((1 - discount / price) * 100);
}

export type StockLevel = "out" | "low" | "ok";

export function stockLevel(stock: number, threshold = 5): StockLevel {
  if (stock <= 0) return "out";
  if (stock <= threshold) return "low";
  return "ok";
}

export const STOCK_STYLES: Record<StockLevel, { label: string; pill: string; bar: string }> = {
  out: { label: "ناموجود", pill: "bg-destructive-light text-destructive", bar: "bg-destructive" },
  low: { label: "رو به اتمام", pill: "bg-warning-light text-warning", bar: "bg-warning" },
  ok: { label: "موجود", pill: "bg-success-light text-success", bar: "bg-success" },
};

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "short", day: "numeric" }).format(
      new Date(iso)
    );
  } catch {
    return "—";
  }
}

export interface BulkResult {
  updated: number;
  failed: { id: string; name: string | null; reason: string }[];
  created?: { id: string; name: string; slug: string }[];
}

export type BulkPayload =
  | { action: "status"; status: ProductStatus }
  | { action: "flag"; flag: "isNew" | "isBestseller"; value: boolean }
  | { action: "delete" }
  | { action: "duplicate" };

export async function runBulk(ids: string[], payload: BulkPayload): Promise<BulkResult> {
  const res = await fetch("/api/admin/products/bulk", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, ids }),
  });
  const json = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    message?: string;
    data?: BulkResult;
  };
  if (!res.ok || !json.success || !json.data) {
    throw new Error(json.message || "خطا در انجام عملیات");
  }
  return json.data;
}
