"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronsDownUp,
  ChevronsUpDown,
  CircleOff,
  FolderOpen,
  FolderTree,
  Layers,
  List,
  ListTree,
  Package,
  Plus,
  Search,
  SearchX,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import {
  buildCategoryTree,
  CategoryRowActions,
  CategoryStatusBadge,
  CategoryThumb,
  CategoryTree,
  type CategoryItem,
  type CategoryNode,
} from "@/components/admin/category-tree";
import { DeleteConfirmDialog } from "@/components/admin/forms/delete-confirm-dialog";

type ViewMode = "tree" | "table";
type StatusFilter = "all" | "active" | "inactive";

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "همه" },
  { value: "active", label: "فعال" },
  { value: "inactive", label: "غیرفعال" },
];

function StatCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  tone: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-soft)]">
      <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${tone}`}>
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-xl font-bold tabular-nums text-[var(--text)]">
          {value.toLocaleString("fa-IR")}
        </p>
        <p className="truncate text-xs text-[var(--text-muted)]">{label}</p>
      </div>
    </div>
  );
}

function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; icon?: LucideIcon }[];
  label: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex shrink-0 rounded-xl border border-[var(--border)] bg-[var(--background)] p-1"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              active
                ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm"
                : "text-[var(--text-secondary)] hover:text-[var(--text)]"
            }`}
          >
            {opt.icon ? <opt.icon className="size-3.5" aria-hidden /> : null}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-1 p-3" aria-hidden>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex animate-pulse items-center gap-3 px-2 py-2">
          <div className="size-7 rounded-lg bg-[var(--surface-secondary)]" />
          <div className="size-11 rounded-xl bg-[var(--surface-secondary)]" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-40 max-w-[60%] rounded bg-[var(--surface-secondary)]" />
            <div className="h-2.5 w-24 rounded bg-[var(--surface-secondary)]" />
          </div>
          <div className="hidden h-6 w-16 rounded-full bg-[var(--surface-secondary)] sm:block" />
        </div>
      ))}
    </div>
  );
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>("tree");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [deleteTarget, setDeleteTarget] = useState<CategoryItem | null>(null);

  const fetchCategories = useCallback(async (isInitial = false) => {
    try {
      const res = await fetch("/api/admin/categories");
      const json = await res.json();
      if (json.success) {
        const data = json.data as CategoryItem[];
        setCategories(data);
        // Open the first level on first load so the structure is visible at a glance.
        if (isInitial) {
          setExpanded(new Set(data.filter((c) => !c.parentId && c.childCount > 0).map((c) => c.id)));
        }
      } else {
        toast.error(json.message || "خطا در بارگذاری دسته‌بندی‌ها");
      }
    } catch {
      toast.error("خطا در بارگذاری دسته‌بندی‌ها");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories(true); // eslint-disable-line react-hooks/set-state-in-effect
  }, [fetchCategories]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/admin/categories/${deleteTarget.id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        toast.success("دسته‌بندی حذف شد");
        setDeleteTarget(null);
        fetchCategories();
      } else {
        toast.error(data.message || "خطا در حذف");
        setDeleteTarget(null);
      }
    } catch {
      toast.error("خطای ارتباط با سرور");
    }
  };

  /* ------------------------------ Derived data ----------------------------- */
  const byId = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const tree = useMemo<CategoryNode[]>(() => buildCategoryTree(categories), [categories]);

  const stats = useMemo(
    () => ({
      total: categories.length,
      roots: categories.filter((c) => !c.parentId).length,
      children: categories.filter((c) => c.parentId).length,
      inactive: categories.filter((c) => !c.isActive).length,
    }),
    [categories],
  );

  const pathOf = useCallback(
    (cat: CategoryItem) => {
      const names: string[] = [];
      const seen = new Set<string>();
      let current = cat.parentId ? byId.get(cat.parentId) : undefined;
      while (current && !seen.has(current.id)) {
        seen.add(current.id);
        names.unshift(current.name);
        current = current.parentId ? byId.get(current.parentId) : undefined;
      }
      return names;
    },
    [byId],
  );

  const q = query.trim().toLowerCase();
  const isFiltering = q !== "" || statusFilter !== "all";

  const matches = useMemo(() => {
    if (!isFiltering) return categories;
    return categories.filter((c) => {
      if (statusFilter === "active" && !c.isActive) return false;
      if (statusFilter === "inactive" && c.isActive) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.slug.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [categories, isFiltering, statusFilter, q]);

  const matchIds = useMemo(
    () => (isFiltering ? new Set(matches.map((c) => c.id)) : null),
    [isFiltering, matches],
  );

  // Matches plus all of their ancestors, so a matching child is shown in context.
  const visibleIds = useMemo(() => {
    if (!matchIds) return null;
    const ids = new Set(matchIds);
    matchIds.forEach((id) => {
      let parentId = byId.get(id)?.parentId ?? null;
      while (parentId && !ids.has(parentId)) {
        ids.add(parentId);
        parentId = byId.get(parentId)?.parentId ?? null;
      }
    });
    return ids;
  }, [matchIds, byId]);

  const toggleExpand = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const expandAll = () =>
    setExpanded(new Set(categories.filter((c) => c.childCount > 0).map((c) => c.id)));
  const collapseAll = () => setExpanded(new Set());

  const resetFilters = () => {
    setQuery("");
    setStatusFilter("all");
  };

  /* --------------------------------- Render -------------------------------- */
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--primary)] text-[var(--primary-foreground)] shadow-[var(--shadow-soft)]">
            <FolderTree className="size-6" aria-hidden />
          </span>
          <div>
            <h1 className="text-xl font-bold text-[var(--text)] sm:text-2xl">مدیریت دسته‌بندی‌ها</h1>
            <p className="mt-0.5 text-sm text-[var(--text-muted)]">
              ساختار دسته‌بندی محصولات فروشگاه را سازمان‌دهی کنید
            </p>
          </div>
        </div>
        <Link
          href="/admin/categories/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-[var(--primary-foreground)] shadow-[var(--shadow-soft)] transition-colors hover:bg-[var(--primary-hover)]"
        >
          <Plus className="size-4" aria-hidden />
          افزودن دسته‌بندی
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={Layers}
          label="کل دسته‌بندی‌ها"
          value={stats.total}
          tone="bg-[var(--surface-secondary)] text-[var(--primary)]"
        />
        <StatCard
          icon={FolderOpen}
          label="دسته‌های اصلی"
          value={stats.roots}
          tone="bg-[var(--info-light)] text-[var(--info)]"
        />
        <StatCard
          icon={ListTree}
          label="زیرمجموعه‌ها"
          value={stats.children}
          tone="bg-[var(--success-light)] text-[var(--success)]"
        />
        <StatCard
          icon={CircleOff}
          label="غیرفعال"
          value={stats.inactive}
          tone="bg-[var(--warning-light)] text-[var(--warning)]"
        />
      </div>

      {/* List */}
      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-soft)]">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-[var(--border)] p-3 sm:p-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="relative w-full xl:max-w-sm">
            <Search
              className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجو بر اساس نام یا نامک..."
              aria-label="جستجوی دسته‌بندی"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] py-2.5 pr-10 pl-9 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/15 [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="پاک کردن جستجو"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--text-muted)] hover:text-[var(--text)]"
              >
                <X className="size-4" aria-hidden />
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              label="فیلتر وضعیت"
              value={statusFilter}
              onChange={setStatusFilter}
              options={STATUS_FILTERS}
            />
            <Segmented
              label="نحوه نمایش"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: "tree", label: "درختی", icon: ListTree },
                { value: "table", label: "جدولی", icon: List },
              ]}
            />
            {viewMode === "tree" && !isFiltering ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={expandAll}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-secondary)] hover:text-[var(--text)]"
                >
                  <ChevronsUpDown className="size-3.5" aria-hidden />
                  باز کردن همه
                </button>
                <button
                  type="button"
                  onClick={collapseAll}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-secondary)] hover:text-[var(--text)]"
                >
                  <ChevronsDownUp className="size-3.5" aria-hidden />
                  بستن همه
                </button>
              </div>
            ) : null}
          </div>
        </div>

        {isFiltering && !loading ? (
          <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--background)] px-4 py-2 text-xs text-[var(--text-secondary)]">
            <span>
              {matches.length.toLocaleString("fa-IR")} نتیجه از{" "}
              {categories.length.toLocaleString("fa-IR")} دسته‌بندی
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="font-medium text-[var(--primary)] hover:underline"
            >
              حذف فیلترها
            </button>
          </div>
        ) : null}

        {/* Content */}
        {loading ? (
          <ListSkeleton />
        ) : categories.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <span className="flex size-16 items-center justify-center rounded-2xl bg-[var(--surface-secondary)] text-[var(--primary)]">
              <FolderTree className="size-7" aria-hidden />
            </span>
            <p className="text-base font-bold text-[var(--text)]">هنوز دسته‌بندی‌ای ساخته نشده</p>
            <p className="max-w-xs text-sm text-[var(--text-muted)]">
              با ساخت اولین دسته‌بندی، محصولات فروشگاه را منظم کنید.
            </p>
            <Link
              href="/admin/categories/new"
              className="mt-2 inline-flex items-center gap-2 rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)]"
            >
              <Plus className="size-4" aria-hidden />
              افزودن دسته‌بندی
            </Link>
          </div>
        ) : matches.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-[var(--surface-secondary)] text-[var(--text-muted)]">
              <SearchX className="size-6" aria-hidden />
            </span>
            <p className="text-sm font-bold text-[var(--text)]">نتیجه‌ای پیدا نشد</p>
            <button
              type="button"
              onClick={resetFilters}
              className="text-sm font-medium text-[var(--primary)] hover:underline"
            >
              حذف فیلترها
            </button>
          </div>
        ) : viewMode === "tree" ? (
          <CategoryTree
            nodes={tree}
            expanded={expanded}
            onToggle={toggleExpand}
            onDelete={setDeleteTarget}
            visibleIds={visibleIds}
            matchIds={matchIds}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--background)] text-right text-xs font-semibold text-[var(--text-muted)]">
                  <th className="px-4 py-3">دسته‌بندی</th>
                  <th className="px-4 py-3">مسیر</th>
                  <th className="px-4 py-3">محصولات</th>
                  <th className="px-4 py-3">ترتیب</th>
                  <th className="px-4 py-3">وضعیت</th>
                  <th className="px-4 py-3">
                    <span className="sr-only">عملیات</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {matches.map((cat) => {
                  const path = pathOf(cat);
                  return (
                    <tr
                      key={cat.id}
                      className="border-b border-[var(--border)] transition-colors last:border-0 hover:bg-[var(--background)]"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <CategoryThumb image={cat.image} name={cat.name} />
                          <div className="min-w-0">
                            <Link
                              href={`/admin/categories/${cat.id}/edit`}
                              className="font-medium text-[var(--text)] hover:text-[var(--primary)]"
                            >
                              {cat.name}
                            </Link>
                            <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]" dir="ltr">
                              {cat.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">
                        {path.length > 0 ? (
                          path.join(" ‹ ")
                        ) : (
                          <span className="rounded-full bg-[var(--surface-secondary)] px-2 py-0.5 text-[10px] font-semibold">
                            دسته اصلی
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                          <Package className="size-3.5 text-[var(--text-muted)]" aria-hidden />
                          {cat.productCount.toLocaleString("fa-IR")}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-[var(--text-secondary)]">
                        {cat.sortOrder.toLocaleString("fa-IR")}
                      </td>
                      <td className="px-4 py-3">
                        <CategoryStatusBadge active={cat.isActive} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end">
                          <CategoryRowActions category={cat} onDelete={setDeleteTarget} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {deleteTarget ? (
        <DeleteConfirmDialog
          title="حذف دسته‌بندی"
          message={`آیا از حذف "${deleteTarget.name}" اطمینان دارید؟ این عمل قابل بازگشت نیست.`}
          onClose={() => setDeleteTarget(null)}
          onConfirmed={handleDelete}
        />
      ) : null}
    </div>
  );
}
