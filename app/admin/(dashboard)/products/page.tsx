"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  FilePen,
  Flame,
  LayoutGrid,
  List,
  Loader2,
  Package,
  PackageX,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  type BulkPayload,
  type FlagFilter,
  type ProductFilters,
  type ProductRow,
  type ProductStats,
  type ProductStatus,
  type SortKey,
  type StockFilter,
  type ViewMode,
  DEFAULT_FILTERS,
  FLAG_LABELS,
  PAGE_SIZES,
  SORT_OPTIONS,
  STATUS_CONFIG,
  STOCK_LABELS,
  fa,
  runBulk,
} from "@/components/admin/product-list/product-list-utils";
import {
  ProductGridView,
  ProductTableView,
  type RowAction,
} from "@/components/admin/product-list/product-views";
import { ProductQuickView } from "@/components/admin/product-list/product-quick-view";

interface Option {
  id: string;
  name: string;
}

interface Meta {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const VIEW_STORAGE_KEY = "zivo.admin.products.view";
const FILTERS_STORAGE_KEY = "zivo.admin.products.filters";

const selectClass =
  "h-10 rounded-xl border border-border bg-surface px-3 text-sm text-text transition-colors hover:border-primary/40 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15";

function readStorage(storage: "local" | "session", key: string): string | null {
  try {
    return (storage === "local" ? window.localStorage : window.sessionStorage).getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(storage: "local" | "session", key: string, value: string) {
  try {
    (storage === "local" ? window.localStorage : window.sessionStorage).setItem(key, value);
  } catch {
    // storage unavailable (private mode / blocked) — preferences just won't persist
  }
}

function parseStoredFilters(raw: string | null): ProductFilters | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<ProductFilters>;
    const merged = { ...DEFAULT_FILTERS, ...parsed };
    if (!SORT_OPTIONS.some((o) => o.value === merged.sort)) merged.sort = DEFAULT_FILTERS.sort;
    if (!PAGE_SIZES.includes(merged.pageSize as (typeof PAGE_SIZES)[number])) {
      merged.pageSize = DEFAULT_FILTERS.pageSize;
    }
    return merged;
  } catch {
    return null;
  }
}

/* -------------------------------------------------------------------------- */
/*                                    Page                                    */
/* -------------------------------------------------------------------------- */

export default function ProductsPage() {
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<ViewMode>("table");
  const [filters, setFilters] = useState<ProductFilters>(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState<ProductRow[]>([]);
  const [meta, setMeta] = useState<Meta>({ total: 0, page: 1, pageSize: DEFAULT_FILTERS.pageSize, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [stats, setStats] = useState<ProductStats | null>(null);
  const [categories, setCategories] = useState<Option[]>([]);
  const [brands, setBrands] = useState<Option[]>([]);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const [bulkRunning, setBulkRunning] = useState(false);
  const [quickView, setQuickView] = useState<ProductRow | null>(null);
  const [deleteTargets, setDeleteTargets] = useState<ProductRow[] | null>(null);
  const [deleting, setDeleting] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);
  const lowStockThreshold = stats?.lowStockThreshold ?? 5;

  /* --------------------------- Restore preferences -------------------------- */
  useEffect(() => {
    const storedView = readStorage("local", VIEW_STORAGE_KEY);
    const storedFilters = parseStoredFilters(readStorage("session", FILTERS_STORAGE_KEY));
    /* eslint-disable react-hooks/set-state-in-effect -- one-time restore of browser-only prefs */
    if (storedView === "grid" || storedView === "table") setView(storedView);
    if (storedFilters) {
      setFilters(storedFilters);
      setSearchInput(storedFilters.search);
    }
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (ready) writeStorage("session", FILTERS_STORAGE_KEY, JSON.stringify(filters));
  }, [filters, ready]);

  const changeView = (next: ViewMode) => {
    setView(next);
    writeStorage("local", VIEW_STORAGE_KEY, next);
  };

  /* ------------------------------ Lookups/stats ----------------------------- */
  useEffect(() => {
    Promise.all([
      fetch("/api/admin/categories").then((r) => r.json()),
      fetch("/api/admin/brands").then((r) => r.json()),
    ])
      .then(([cat, brand]) => {
        if (cat.success) setCategories(cat.data);
        if (brand.success) setBrands(brand.data);
      })
      .catch(() => {
        /* filters will just be empty */
      });
  }, []);

  const loadStats = useCallback(() => {
    fetch("/api/admin/products/stats")
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setStats(json.data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  /* --------------------------------- Search -------------------------------- */
  useEffect(() => {
    const t = window.setTimeout(() => {
      setFilters((f) => (f.search === searchInput.trim() ? f : { ...f, search: searchInput.trim() }));
      setPage(1);
    }, 350);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  // "/" focuses search (when not typing elsewhere)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* ------------------------------- Fetch list ------------------------------- */
  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    const sort = SORT_OPTIONS.find((o) => o.value === filters.sort) ?? SORT_OPTIONS[0];
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(filters.pageSize),
      sortBy: sort.sortBy,
      sortOrder: sort.sortOrder,
    });
    if (filters.search) params.set("search", filters.search);
    if (filters.categoryId) params.set("categoryId", filters.categoryId);
    if (filters.brandId) params.set("brandId", filters.brandId);
    if (filters.status) params.set("status", filters.status);
    if (filters.stock) params.set("stock", filters.stock);
    if (filters.flag) params.set("flag", filters.flag);

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setLoadError(false);
    fetch(`/api/admin/products?${params}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((json: { success?: boolean; data?: ProductRow[]; meta?: Meta }) => {
        if (!json.success || !json.data || !json.meta) throw new Error("bad response");
        setRows(json.data);
        setMeta(json.meta);
        // Drop selections that are no longer visible
        setSelected((prev) => {
          const visible = new Set(json.data!.map((r) => r.id));
          const next = new Set([...prev].filter((id) => visible.has(id)));
          return next.size === prev.size ? prev : next;
        });
        // If a mutation emptied the last page, step back
        if (json.data.length === 0 && json.meta.page > 1 && json.meta.total > 0) {
          setPage(Math.max(1, json.meta.totalPages));
        }
      })
      .catch((err: unknown) => {
        if ((err as Error)?.name === "AbortError") return;
        setLoadError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [ready, filters, page, reloadKey]);

  const refresh = useCallback(() => {
    setReloadKey((k) => k + 1);
    loadStats();
  }, [loadStats]);

  /* ------------------------------ Filter helpers ---------------------------- */
  const updateFilter = <K extends keyof ProductFilters>(key: K, value: ProductFilters[K]) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };

  const applyQuickFilter = (patch: Partial<ProductFilters>) => {
    setFilters((f) => ({ ...f, status: "", stock: "", ...patch }));
    setPage(1);
  };

  const clearFilters = () => {
    setFilters((f) => ({ ...DEFAULT_FILTERS, sort: f.sort, pageSize: f.pageSize }));
    setSearchInput("");
    setPage(1);
  };

  const chips = useMemo(() => {
    const list: { key: keyof ProductFilters; label: string }[] = [];
    if (filters.search) list.push({ key: "search", label: `جستجو: «${filters.search}»` });
    if (filters.categoryId) {
      list.push({
        key: "categoryId",
        label: `دسته: ${categories.find((c) => c.id === filters.categoryId)?.name ?? "…"}`,
      });
    }
    if (filters.brandId) {
      list.push({ key: "brandId", label: `برند: ${brands.find((b) => b.id === filters.brandId)?.name ?? "…"}` });
    }
    if (filters.status) list.push({ key: "status", label: `وضعیت: ${STATUS_CONFIG[filters.status].label}` });
    if (filters.stock) list.push({ key: "stock", label: STOCK_LABELS[filters.stock] });
    if (filters.flag) list.push({ key: "flag", label: FLAG_LABELS[filters.flag] });
    return list;
  }, [filters, categories, brands]);

  const removeChip = (key: keyof ProductFilters) => {
    if (key === "search") setSearchInput("");
    updateFilter(key, DEFAULT_FILTERS[key]);
  };

  /* ------------------------------- Selection ------------------------------- */
  const toggleOne = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () =>
    setSelected((prev) => {
      const allOnPage = rows.length > 0 && rows.every((r) => prev.has(r.id));
      return allOnPage ? new Set() : new Set(rows.map((r) => r.id));
    });

  /* -------------------------------- Mutations ------------------------------- */
  const runAction = useCallback(
    async (ids: string[], payload: BulkPayload) => {
      if (ids.length === 0) return;
      setBusyIds((prev) => new Set([...prev, ...ids]));
      if (ids.length > 1) setBulkRunning(true);

      // Optimistic update for cheap field changes
      if (payload.action === "status" || payload.action === "flag") {
        const idSet = new Set(ids);
        setRows((prev) =>
          prev.map((r) => {
            if (!idSet.has(r.id)) return r;
            return payload.action === "status"
              ? { ...r, status: payload.status }
              : { ...r, [payload.flag]: payload.value };
          })
        );
      }

      try {
        const result = await runBulk(ids, payload);
        const count = fa(result.updated);
        if (result.updated > 0) {
          switch (payload.action) {
            case "status":
              toast.success(`وضعیت ${count} محصول به «${STATUS_CONFIG[payload.status].label}» تغییر کرد`);
              break;
            case "flag":
              toast.success(`برچسب ${count} محصول به‌روزرسانی شد`);
              break;
            case "delete":
              toast.success(`${count} محصول حذف شد`);
              break;
            case "duplicate": {
              const first = result.created?.[0];
              if (result.created?.length === 1 && first) {
                toast.success("کپی محصول به‌صورت پیش‌نویس ساخته شد", {
                  action: {
                    label: "ویرایش کپی",
                    onClick: () => {
                      window.location.href = `/admin/products/${first.id}/edit`;
                    },
                  },
                });
              } else {
                toast.success(`${count} کپی به‌صورت پیش‌نویس ساخته شد`);
              }
              break;
            }
          }
        }
        if (result.failed.length > 0) {
          const preview = result.failed
            .slice(0, 3)
            .map((f) => `${f.name ?? `#${f.id}`}: ${f.reason}`)
            .join("\n");
          const more = result.failed.length > 3 ? `\nو ${fa(result.failed.length - 3)} مورد دیگر` : "";
          toast.error(`${fa(result.failed.length)} مورد انجام نشد`, {
            description: preview + more,
            duration: 8000,
          });
        }
        if (payload.action === "delete" || payload.action === "duplicate") {
          setSelected(new Set());
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "خطا در انجام عملیات");
      } finally {
        setBusyIds((prev) => {
          const next = new Set(prev);
          ids.forEach((id) => next.delete(id));
          return next;
        });
        setBulkRunning(false);
        refresh();
      }
    },
    [refresh]
  );

  const handleRowAction = (row: ProductRow, action: RowAction) => {
    if (action.type === "quick-view") setQuickView(row);
    else if (action.type === "delete") setDeleteTargets([row]);
    else void runAction([row.id], action.payload);
  };

  const confirmDelete = async () => {
    if (!deleteTargets) return;
    setDeleting(true);
    await runAction(
      deleteTargets.map((r) => r.id),
      { action: "delete" }
    );
    setDeleting(false);
    setDeleteTargets(null);
    if (quickView && deleteTargets.some((r) => r.id === quickView.id)) setQuickView(null);
  };

  const selectedRows = rows.filter((r) => selected.has(r.id));
  const selectedIds = selectedRows.map((r) => r.id);
  const hasFilters = chips.length > 0;
  const catalogEmpty = stats?.total === 0 && !hasFilters;
  const from = meta.total === 0 ? 0 : (meta.page - 1) * meta.pageSize + 1;
  const to = Math.min(meta.total, meta.page * meta.pageSize);

  /* --------------------------------- Render -------------------------------- */
  return (
    <div className="space-y-6 pb-24">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[var(--shadow-gold)]">
            <Package className="size-6" aria-hidden />
          </span>
          <div>
            <h1 className="text-xl font-bold text-text sm:text-2xl">مدیریت محصولات</h1>
            <p className="mt-0.5 text-sm text-text-muted">
              {stats ? `${fa(stats.total)} محصول در فروشگاه` : "در حال بارگذاری..."}
              {stats && stats.lowStock + stats.outOfStock > 0 ? (
                <span className="text-warning">
                  {" "}
                  · {fa(stats.lowStock + stats.outOfStock)} مورد نیاز به شارژ موجودی
                </span>
              ) : null}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            aria-label="به‌روزرسانی فهرست"
            title="به‌روزرسانی"
            className="flex size-10 items-center justify-center rounded-xl border border-border bg-surface text-text-secondary transition-colors hover:border-primary hover:text-primary disabled:opacity-60"
          >
            <RefreshCw className={cn("size-4", loading && "animate-spin")} aria-hidden />
          </button>
          <Link
            href="/admin/products/new"
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground shadow-[var(--shadow-soft)] transition-colors hover:bg-primary-hover sm:flex-none"
          >
            <Plus className="size-4" aria-hidden />
            افزودن محصول
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <StatCard
          icon={Package}
          label="همه محصولات"
          value={stats?.total}
          tone="primary"
          active={!filters.status && !filters.stock}
          onClick={() => applyQuickFilter({})}
        />
        <StatCard
          icon={CheckCircle2}
          label="فعال"
          value={stats?.active}
          tone="success"
          active={filters.status === "active" && !filters.stock}
          onClick={() => applyQuickFilter({ status: "active" })}
        />
        <StatCard
          icon={FilePen}
          label="پیش‌نویس"
          value={stats?.draft}
          tone="warning"
          active={filters.status === "draft" && !filters.stock}
          onClick={() => applyQuickFilter({ status: "draft" })}
        />
        <StatCard
          icon={Archive}
          label="بایگانی"
          value={stats?.archived}
          tone="muted"
          active={filters.status === "archived" && !filters.stock}
          onClick={() => applyQuickFilter({ status: "archived" })}
        />
        <StatCard
          icon={AlertTriangle}
          label={`موجودی کم (≤ ${fa(lowStockThreshold)})`}
          value={stats?.lowStock}
          tone="warning"
          active={filters.stock === "low" && !filters.status}
          onClick={() => applyQuickFilter({ stock: "low" })}
        />
        <StatCard
          icon={PackageX}
          label="ناموجود"
          value={stats?.outOfStock}
          tone="destructive"
          active={filters.stock === "out" && !filters.status}
          onClick={() => applyQuickFilter({ stock: "out" })}
        />
      </div>

      {/* Toolbar */}
      <div className="space-y-3 rounded-2xl border border-border bg-surface p-3 shadow-[var(--shadow-soft)] sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-text-muted"
              aria-hidden
            />
            <input
              ref={searchRef}
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="جستجو در نام، نامک یا شناسه محصول..."
              aria-label="جستجوی محصول"
              className="h-10 w-full rounded-xl border border-border bg-background ps-9 pe-16 text-sm text-text placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 [&::-webkit-search-cancel-button]:hidden"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label="پاک کردن جستجو"
                className="absolute end-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-text-muted hover:bg-surface-secondary hover:text-text"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute end-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-surface px-1.5 font-mono text-[10px] text-text-muted sm:block">
                /
              </kbd>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label className="sr-only" htmlFor="pl-sort">
              مرتب‌سازی
            </label>
            <select
              id="pl-sort"
              value={filters.sort}
              onChange={(e) => updateFilter("sort", e.target.value as SortKey)}
              className={cn(selectClass, "min-w-0 flex-1 lg:w-44 lg:flex-none")}
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  مرتب‌سازی: {o.label}
                </option>
              ))}
            </select>

            <div
              role="group"
              aria-label="نحوه نمایش"
              className="flex h-10 shrink-0 items-center rounded-xl border border-border bg-background p-1"
            >
              <ViewToggle active={view === "table"} label="نمای جدولی" icon={List} onClick={() => changeView("table")} />
              <ViewToggle active={view === "grid"} label="نمای کارتی" icon={LayoutGrid} onClick={() => changeView("grid")} />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs font-medium text-text-muted">
            <SlidersHorizontal className="size-3.5" aria-hidden />
            فیلترها:
          </span>
          <select
            aria-label="فیلتر دسته‌بندی"
            value={filters.categoryId}
            onChange={(e) => updateFilter("categoryId", e.target.value)}
            className={cn(selectClass, "h-9 max-w-44 text-xs")}
          >
            <option value="">همه دسته‌بندی‌ها</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            aria-label="فیلتر برند"
            value={filters.brandId}
            onChange={(e) => updateFilter("brandId", e.target.value)}
            className={cn(selectClass, "h-9 max-w-40 text-xs")}
          >
            <option value="">همه برندها</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <select
            aria-label="فیلتر وضعیت"
            value={filters.status}
            onChange={(e) => updateFilter("status", e.target.value as ProductFilters["status"])}
            className={cn(selectClass, "h-9 text-xs")}
          >
            <option value="">همه وضعیت‌ها</option>
            {(Object.keys(STATUS_CONFIG) as ProductStatus[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_CONFIG[s].label}
              </option>
            ))}
          </select>
          <select
            aria-label="فیلتر موجودی"
            value={filters.stock}
            onChange={(e) => updateFilter("stock", e.target.value as StockFilter)}
            className={cn(selectClass, "h-9 text-xs")}
          >
            <option value="">همه موجودی‌ها</option>
            <option value="in">موجود</option>
            <option value="low">موجودی کم</option>
            <option value="out">ناموجود</option>
          </select>
          <select
            aria-label="فیلتر ویژگی"
            value={filters.flag}
            onChange={(e) => updateFilter("flag", e.target.value as FlagFilter)}
            className={cn(selectClass, "h-9 text-xs")}
          >
            <option value="">همه ویژگی‌ها</option>
            <option value="new">محصولات جدید</option>
            <option value="bestseller">پرفروش‌ها</option>
            <option value="discount">دارای تخفیف</option>
          </select>
        </div>

        {hasFilters ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
            {chips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex items-center gap-1 rounded-full border border-gold-dark/30 bg-gold-light/40 py-1 ps-3 pe-1 text-xs font-medium text-primary"
              >
                {chip.label}
                <button
                  type="button"
                  onClick={() => removeChip(chip.key)}
                  aria-label={`حذف فیلتر ${chip.label}`}
                  className="flex size-5 items-center justify-center rounded-full hover:bg-primary/10"
                >
                  <X className="size-3" aria-hidden />
                </button>
              </span>
            ))}
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-medium text-text-muted underline-offset-4 hover:text-destructive hover:underline"
            >
              پاک کردن همه
            </button>
          </div>
        ) : null}
      </div>

      {/* Result summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-text-muted">
        <span aria-live="polite">
          {loading && rows.length === 0
            ? "در حال بارگذاری..."
            : meta.total > 0
              ? `نمایش ${fa(from)} تا ${fa(to)} از ${fa(meta.total)} محصول`
              : "محصولی یافت نشد"}
        </span>
        {rows.length > 0 ? (
          <button
            type="button"
            onClick={toggleAll}
            className="text-xs font-medium text-primary hover:underline md:hidden"
          >
            {rows.every((r) => selected.has(r.id)) ? "لغو انتخاب همه" : "انتخاب همه این صفحه"}
          </button>
        ) : null}
      </div>

      {/* Content */}
      {loadError ? (
        <StateBox
          icon={AlertTriangle}
          title="دریافت فهرست محصولات ناموفق بود"
          description="اتصال اینترنت را بررسی کنید و دوباره تلاش کنید."
          action={
            <button
              type="button"
              onClick={refresh}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
            >
              <RefreshCw className="size-4" aria-hidden />
              تلاش دوباره
            </button>
          }
        />
      ) : loading && rows.length === 0 ? (
        <LoadingSkeleton view={view} count={Math.min(filters.pageSize, 8)} />
      ) : rows.length === 0 ? (
        catalogEmpty ? (
          <StateBox
            icon={Package}
            title="هنوز محصولی ثبت نکرده‌اید"
            description="اولین محصول فروشگاه را اضافه کنید تا در اینجا نمایش داده شود."
            action={
              <Link
                href="/admin/products/new"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
              >
                <Plus className="size-4" aria-hidden />
                افزودن اولین محصول
              </Link>
            }
          />
        ) : (
          <StateBox
            icon={Search}
            title="نتیجه‌ای مطابق فیلترها یافت نشد"
            description="عبارت جستجو یا فیلترهای انتخاب‌شده را تغییر دهید."
            action={
              hasFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-medium text-text-secondary hover:border-primary hover:text-primary"
                >
                  <X className="size-4" aria-hidden />
                  پاک کردن فیلترها
                </button>
              ) : null
            }
          />
        )
      ) : (
        <div className={cn("transition-opacity", loading && "pointer-events-none opacity-60")} aria-busy={loading}>
          {view === "table" ? (
            <ProductTableView
              rows={rows}
              selected={selected}
              busyIds={busyIds}
              lowStockThreshold={lowStockThreshold}
              onToggle={toggleOne}
              onToggleAll={toggleAll}
              onAction={handleRowAction}
            />
          ) : (
            <ProductGridView
              rows={rows}
              selected={selected}
              busyIds={busyIds}
              lowStockThreshold={lowStockThreshold}
              onToggle={toggleOne}
              onToggleAll={toggleAll}
              onAction={handleRowAction}
            />
          )}
        </div>
      )}

      {/* Pagination */}
      {rows.length > 0 && !loadError ? (
        <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
          <div className="flex items-center gap-2 text-xs text-text-muted">
            <label htmlFor="pl-page-size">تعداد در هر صفحه:</label>
            <select
              id="pl-page-size"
              value={filters.pageSize}
              onChange={(e) => updateFilter("pageSize", Number(e.target.value))}
              className={cn(selectClass, "h-8 px-2 text-xs")}
            >
              {PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {fa(size)}
                </option>
              ))}
            </select>
          </div>
          <Pager page={meta.page} totalPages={meta.totalPages} onChange={setPage} />
        </div>
      ) : null}

      {/* Bulk action bar */}
      {selectedIds.length > 0 ? (
        <div className="fixed inset-x-3 bottom-4 z-40 mx-auto flex max-w-3xl flex-wrap items-center gap-2 rounded-2xl border border-border bg-surface/95 p-2.5 shadow-[var(--shadow-soft-lg)] backdrop-blur motion-safe:animate-in motion-safe:slide-in-from-bottom-4 sm:flex-nowrap">
          <div className="flex items-center gap-2 ps-1.5">
            <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-primary px-2 text-xs font-bold text-primary-foreground">
              {fa(selectedIds.length)}
            </span>
            <span className="text-sm font-medium text-text">انتخاب شده</span>
          </div>
          <div className="ms-auto flex flex-wrap items-center gap-1.5">
            <DropdownMenu dir="rtl">
              <DropdownMenuTrigger asChild disabled={bulkRunning}>
                <button type="button" className={bulkBtn}>
                  <CheckCircle2 className="size-4" aria-hidden />
                  وضعیت
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" side="top" className="min-w-40">
                <DropdownMenuLabel className="text-xs text-text-muted">تغییر وضعیت به</DropdownMenuLabel>
                {(Object.keys(STATUS_CONFIG) as ProductStatus[]).map((status) => (
                  <DropdownMenuItem key={status} onSelect={() => void runAction(selectedIds, { action: "status", status })}>
                    <span className={cn("size-2 rounded-full", STATUS_CONFIG[status].dot)} aria-hidden />
                    {STATUS_CONFIG[status].label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu dir="rtl">
              <DropdownMenuTrigger asChild disabled={bulkRunning}>
                <button type="button" className={bulkBtn}>
                  <Tag className="size-4" aria-hidden />
                  برچسب‌ها
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" side="top" className="min-w-48">
                <DropdownMenuItem onSelect={() => void runAction(selectedIds, { action: "flag", flag: "isNew", value: true })}>
                  <Sparkles className="size-4" aria-hidden />
                  افزودن برچسب «جدید»
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => void runAction(selectedIds, { action: "flag", flag: "isNew", value: false })}>
                  <Sparkles className="size-4 opacity-40" aria-hidden />
                  حذف برچسب «جدید»
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => void runAction(selectedIds, { action: "flag", flag: "isBestseller", value: true })}
                >
                  <Flame className="size-4" aria-hidden />
                  افزودن به پرفروش‌ها
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => void runAction(selectedIds, { action: "flag", flag: "isBestseller", value: false })}
                >
                  <Flame className="size-4 opacity-40" aria-hidden />
                  حذف از پرفروش‌ها
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <button
              type="button"
              disabled={bulkRunning}
              onClick={() => void runAction(selectedIds, { action: "duplicate" })}
              className={bulkBtn}
            >
              <Copy className="size-4" aria-hidden />
              کپی
            </button>
            <button
              type="button"
              disabled={bulkRunning}
              onClick={() => setDeleteTargets(selectedRows)}
              className={cn(bulkBtn, "text-destructive hover:border-destructive/40 hover:bg-destructive-light")}
            >
              <Trash2 className="size-4" aria-hidden />
              حذف
            </button>
            <span className="mx-0.5 hidden h-6 w-px bg-border sm:block" aria-hidden />
            {bulkRunning ? (
              <Loader2 className="mx-2 size-4 animate-spin text-text-muted" aria-label="در حال انجام" />
            ) : (
              <button
                type="button"
                onClick={() => setSelected(new Set())}
                aria-label="لغو انتخاب"
                className="flex size-9 items-center justify-center rounded-xl text-text-muted hover:bg-surface-secondary hover:text-text"
              >
                <X className="size-4" aria-hidden />
              </button>
            )}
          </div>
        </div>
      ) : null}

      <ProductQuickView
        row={quickView}
        lowStockThreshold={lowStockThreshold}
        onOpenChange={(open) => {
          if (!open) setQuickView(null);
        }}
      />

      {/* Delete confirmation */}
      <Dialog
        open={!!deleteTargets}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTargets(null);
        }}
      >
        <DialogContent className="sm:max-w-md" showCloseButton={!deleting}>
          <DialogHeader className="items-center text-center sm:text-center">
            <span className="mb-2 flex size-12 items-center justify-center rounded-full bg-destructive-light text-destructive">
              <Trash2 className="size-5" aria-hidden />
            </span>
            <DialogTitle>
              {deleteTargets && deleteTargets.length > 1
                ? `حذف ${fa(deleteTargets.length)} محصول`
                : "حذف محصول"}
            </DialogTitle>
            <DialogDescription className="leading-6">
              {deleteTargets && deleteTargets.length === 1
                ? `آیا از حذف «${deleteTargets[0]?.name}» اطمینان دارید؟ این عمل قابل بازگشت نیست.`
                : "آیا از حذف محصولات انتخاب‌شده اطمینان دارید؟ این عمل قابل بازگشت نیست."}
            </DialogDescription>
          </DialogHeader>
          {deleteTargets && deleteTargets.length > 1 ? (
            <ul className="max-h-40 space-y-1 overflow-y-auto rounded-xl border border-border bg-background p-2 text-sm">
              {deleteTargets.map((r) => (
                <li key={r.id} className="truncate px-2 py-1 text-text-secondary">
                  {r.name}
                </li>
              ))}
            </ul>
          ) : null}
          {deleteTargets?.some((r) => (r.orderCount ?? 0) > 0) ? (
            <p className="flex items-start gap-2 rounded-xl bg-warning-light p-3 text-xs leading-5 text-warning">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              محصولاتی که در سفارش‌ها ثبت شده‌اند حذف نمی‌شوند. برای پنهان کردن آن‌ها از «بایگانی» استفاده کنید.
            </p>
          ) : null}
          <DialogFooter className="gap-2 sm:justify-center">
            <button
              type="button"
              disabled={deleting}
              onClick={() => setDeleteTargets(null)}
              className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-text-secondary hover:bg-surface-secondary disabled:opacity-60"
            >
              انصراف
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={confirmDelete}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-destructive px-4 py-2 text-sm font-medium text-white hover:bg-destructive/90 disabled:opacity-60"
            >
              {deleting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Trash2 className="size-4" aria-hidden />}
              حذف
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 UI helpers                                 */
/* -------------------------------------------------------------------------- */

const bulkBtn =
  "inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-medium text-text-secondary transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50";

const TONES: Record<string, { icon: string; ring: string }> = {
  primary: { icon: "bg-primary/10 text-primary", ring: "border-primary ring-primary/15" },
  success: { icon: "bg-success-light text-success", ring: "border-success ring-success/15" },
  warning: { icon: "bg-warning-light text-warning", ring: "border-warning ring-warning/15" },
  destructive: { icon: "bg-destructive-light text-destructive", ring: "border-destructive ring-destructive/15" },
  muted: { icon: "bg-surface-secondary text-text-secondary", ring: "border-text-muted ring-text-muted/15" },
};

function StatCard({
  icon: Icon,
  label,
  value,
  tone,
  active,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  value: number | undefined;
  tone: keyof typeof TONES;
  active: boolean;
  onClick: () => void;
}) {
  const t = TONES[tone]!;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "group flex items-center gap-3 rounded-2xl border bg-surface p-3.5 text-start shadow-[var(--shadow-soft)] transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-soft-lg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:hover:translate-y-0",
        active ? cn("ring-2", t.ring) : "border-border"
      )}
    >
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", t.icon)}>
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[11px] text-text-muted">{label}</span>
        {value === undefined ? (
          <Skeleton className="mt-1 h-6 w-10" />
        ) : (
          <span className="block text-xl font-bold tabular-nums text-text">{fa(value)}</span>
        )}
      </span>
    </button>
  );
}

function ViewToggle({
  active,
  label,
  icon: Icon,
  onClick,
}: {
  active: boolean;
  label: string;
  icon: LucideIcon;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={cn(
        "flex h-full w-9 items-center justify-center rounded-lg transition-colors",
        active ? "bg-primary text-primary-foreground shadow" : "text-text-muted hover:text-text"
      )}
    >
      <Icon className="size-4" aria-hidden />
    </button>
  );
}

function StateBox({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-surface px-6 py-16 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-surface-secondary text-text-muted">
        <Icon className="size-7" aria-hidden />
      </span>
      <div>
        <p className="text-base font-bold text-text">{title}</p>
        <p className="mt-1 text-sm text-text-muted">{description}</p>
      </div>
      {action}
    </div>
  );
}

function LoadingSkeleton({ view, count }: { view: ViewMode; count: number }) {
  if (view === "grid") {
    return (
      <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4" aria-hidden>
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-2xl border border-border bg-surface">
            <Skeleton className="aspect-[4/5] rounded-none" />
            <div className="space-y-2 p-3.5">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="mt-3 h-5 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 border-b border-border px-4 py-3 last:border-0">
          <Skeleton className="size-4" />
          <Skeleton className="size-14 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-1/5" />
          </div>
          <Skeleton className="hidden h-4 w-24 md:block" />
          <Skeleton className="hidden h-4 w-20 md:block" />
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}

function Pager({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  const pages: (number | "gap")[] = [];
  const siblings = 1;
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - page) <= siblings) pages.push(p);
    else if (pages[pages.length - 1] !== "gap") pages.push("gap");
  }

  const go = (p: number) => {
    onChange(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const btn =
    "flex h-9 min-w-9 items-center justify-center rounded-xl border px-2 text-sm font-medium tabular-nums transition-colors disabled:pointer-events-none disabled:opacity-40";

  return (
    <nav aria-label="صفحه‌بندی" className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => go(page - 1)}
        disabled={page <= 1}
        aria-label="صفحه قبل"
        className={cn(btn, "border-border bg-surface text-text-secondary hover:border-primary hover:text-primary")}
      >
        <ChevronRight className="size-4" aria-hidden />
      </button>
      {pages.map((p, i) =>
        p === "gap" ? (
          <span key={`gap-${i}`} className="px-1 text-text-muted" aria-hidden>
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => go(p)}
            aria-current={p === page ? "page" : undefined}
            aria-label={`صفحه ${fa(p)}`}
            className={cn(
              btn,
              p === page
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-surface text-text-secondary hover:border-primary hover:text-primary"
            )}
          >
            {fa(p)}
          </button>
        )
      )}
      <button
        type="button"
        onClick={() => go(page + 1)}
        disabled={page >= totalPages}
        aria-label="صفحه بعد"
        className={cn(btn, "border-border bg-surface text-text-secondary hover:border-primary hover:text-primary")}
      >
        <ChevronLeft className="size-4" aria-hidden />
      </button>
    </nav>
  );
}
