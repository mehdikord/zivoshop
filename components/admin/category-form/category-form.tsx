"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  ExternalLink,
  Eye,
  FileText,
  FolderTree,
  ImageIcon,
  Library,
  ListOrdered,
  ListTree,
  Loader2,
  Package,
  Power,
  Save,
  Search,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { toEnglishDigits } from "@/lib/utils";
import {
  buildCategoryTree,
  CategoryStatusBadge,
  CategoryThumb,
  type CategoryItem,
  type CategoryNode,
} from "@/components/admin/category-tree";
import { MediaPickerDialog } from "@/components/admin/media/media-picker-dialog";
import type { MediaItem } from "@/components/admin/media/media-helpers";

interface CategoryFormProps {
  mode: "create" | "edit";
  /** Required in edit mode. */
  categoryId?: string;
  /** Pre-selected parent in create mode (e.g. "add subcategory"). */
  defaultParentId?: string;
}

interface FormState {
  name: string;
  slug: string;
  description: string;
  image: string;
  sortOrder: string;
  parentId: string;
  isActive: boolean;
}

type FormErrors = Partial<Record<keyof FormState, string>>;

const EMPTY_FORM: FormState = {
  name: "",
  slug: "",
  description: "",
  image: "",
  sortOrder: "0",
  parentId: "",
  isActive: true,
};

const LIST_HREF = "/admin/categories";

/** Unicode-aware slug: keeps Persian/Latin letters and digits, joins words with "-". */
function toSlug(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}-]+/gu, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");
}

function categoryToForm(c: CategoryItem): FormState {
  return {
    name: c.name,
    slug: c.slug,
    description: c.description ?? "",
    image: c.image ?? "",
    sortOrder: String(c.sortOrder ?? 0),
    parentId: c.parentId ?? "",
    isActive: c.isActive,
  };
}

/* -------------------------------------------------------------------------- */
/*                               Small UI pieces                              */
/* -------------------------------------------------------------------------- */

const inputClass =
  "w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/15 aria-[invalid=true]:border-[var(--destructive)]";
const labelClass = "mb-1.5 block text-sm font-medium text-[var(--text)]";

function Card({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-soft)]">
      <header className="flex items-start gap-3 border-b border-[var(--border)] px-5 py-4">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-secondary)] text-[var(--primary)]">
          <Icon className="size-[18px]" aria-hidden />
        </span>
        <div>
          <h2 className="text-sm font-bold text-[var(--text)]">{title}</h2>
          {description ? (
            <p className="mt-0.5 text-xs leading-5 text-[var(--text-muted)]">{description}</p>
          ) : null}
        </div>
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

function Required() {
  return <span className="ms-0.5 text-[var(--destructive)]">*</span>;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 text-xs text-[var(--destructive)]">
      {message}
    </p>
  );
}

function SaveButton({
  saving,
  mode,
  onClick,
}: {
  saving: boolean;
  mode: "create" | "edit";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={saving}
      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-5 py-2 text-sm font-semibold text-[var(--primary-foreground)] transition-colors hover:bg-[var(--primary-hover)] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {saving ? (
        <Loader2 className="size-4 animate-spin" aria-hidden />
      ) : (
        <Save className="size-4" aria-hidden />
      )}
      {saving ? "در حال ذخیره..." : mode === "create" ? "ایجاد دسته‌بندی" : "ذخیره تغییرات"}
    </button>
  );
}

interface ParentOption {
  id: string;
  name: string;
  image: string | null;
  depth: number;
  /** Names from the root down to (and including) this category. */
  trail: string[];
}

/* -------------------------------------------------------------------------- */
/*                                 Main form                                  */
/* -------------------------------------------------------------------------- */

export function CategoryForm({ mode, categoryId, defaultParentId }: CategoryFormProps) {
  const router = useRouter();

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [initial, setInitial] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [autoSlug, setAutoSlug] = useState(mode === "create");

  const [all, setAll] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [parentQuery, setParentQuery] = useState("");

  /* ----------------------------- Data loading ----------------------------- */
  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/categories")
      .then((r) => r.json())
      .then((json) => {
        if (cancelled) return;
        if (!json.success) {
          toast.error(json.message || "خطا در دریافت اطلاعات");
          if (mode === "edit") setNotFound(true);
          return;
        }
        const list = json.data as CategoryItem[];
        setAll(list);
        if (mode === "edit") {
          const current = list.find((c) => c.id === categoryId);
          if (current) {
            const next = categoryToForm(current);
            setForm(next);
            setInitial(next);
          } else {
            setNotFound(true);
          }
        } else if (defaultParentId && list.some((c) => c.id === defaultParentId)) {
          const next = { ...EMPTY_FORM, parentId: defaultParentId };
          setForm(next);
          setInitial(next);
        }
      })
      .catch(() => {
        if (!cancelled) toast.error("خطا در دریافت اطلاعات");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [mode, categoryId, defaultParentId]);

  /* --------------------------- Dirty-state guard -------------------------- */
  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(initial),
    [form, initial],
  );

  useEffect(() => {
    if (!isDirty || saving) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty, saving]);

  /* -------------------------------- Helpers ------------------------------- */
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleNameChange = (value: string) => {
    set("name", value);
    if (autoSlug) set("slug", toSlug(value));
  };

  /* ------------------------------ Derived data ---------------------------- */
  // Every category that may be chosen as parent: the category itself and its
  // whole subtree are skipped, otherwise the tree would contain a cycle.
  const parentOptions = useMemo<ParentOption[]>(() => {
    const out: ParentOption[] = [];
    const walk = (nodes: CategoryNode[], depth: number, trail: string[]) => {
      nodes.forEach((n) => {
        if (mode === "edit" && n.id === categoryId) return;
        const nextTrail = [...trail, n.name];
        out.push({ id: n.id, name: n.name, image: n.image, depth, trail: nextTrail });
        walk(n.children, depth + 1, nextTrail);
      });
    };
    walk(buildCategoryTree(all), 0, []);
    return out;
  }, [all, mode, categoryId]);

  const pq = parentQuery.trim().toLowerCase();
  const shownParents = pq
    ? parentOptions.filter((p) => p.name.toLowerCase().includes(pq))
    : parentOptions;
  const selectedParent = parentOptions.find((p) => p.id === form.parentId);

  const children = useMemo(
    () => (mode === "edit" ? all.filter((c) => c.parentId === categoryId) : []),
    [all, mode, categoryId],
  );
  const current = mode === "edit" ? all.find((c) => c.id === categoryId) : undefined;

  /* -------------------------------- Submit -------------------------------- */
  const validate = () => {
    const next: FormErrors = {};
    const name = form.name.trim();
    const slug = form.slug.trim();
    const others = all.filter((c) => c.id !== categoryId);

    if (!name) next.name = "نام دسته‌بندی الزامی است";
    else if (others.some((c) => c.name === name)) next.name = "این نام قبلاً استفاده شده است";

    if (!slug) next.slug = "نامک (Slug) الزامی است";
    else if (/\s/.test(slug)) next.slug = "نامک نباید فاصله داشته باشد";
    else if (others.some((c) => c.slug === slug)) next.slug = "این نامک قبلاً استفاده شده است";

    const order = Number(form.sortOrder);
    if (form.sortOrder !== "" && (!Number.isInteger(order) || order < 0))
      next.sortOrder = "ترتیب نمایش باید عدد صحیح غیرمنفی باشد";

    setErrors(next);
    return Object.values(next)[0] ?? null;
  };

  const handleSave = async () => {
    const firstError = validate();
    if (firstError) {
      toast.error(firstError);
      return;
    }

    setSaving(true);
    try {
      const url =
        mode === "create" ? "/api/admin/categories" : `/api/admin/categories/${categoryId}`;
      const res = await fetch(url, {
        method: mode === "create" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          slug: form.slug.trim(),
          description: form.description.trim() || null,
          image: form.image || null,
          sortOrder: Number(form.sortOrder) || 0,
          parentId: form.parentId || null,
          isActive: form.isActive,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(
          mode === "create" ? "دسته‌بندی با موفقیت ایجاد شد" : "تغییرات دسته‌بندی ذخیره شد",
        );
        setInitial(form);
        router.push(LIST_HREF);
        router.refresh();
      } else {
        toast.error(data.message || "خطا در ذخیره");
        setSaving(false);
      }
    } catch {
      toast.error("خطای ارتباط با سرور");
      setSaving(false);
    }
  };

  /* -------------------------------- Render -------------------------------- */
  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="size-7 animate-spin text-[var(--text-muted)]" aria-hidden />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
        <p className="text-base font-bold text-[var(--text)]">دسته‌بندی مورد نظر یافت نشد</p>
        <Link href={LIST_HREF} className="text-sm text-[var(--primary)] hover:underline">
          بازگشت به فهرست دسته‌بندی‌ها
        </Link>
      </div>
    );
  }

  const title = mode === "create" ? "افزودن دسته‌بندی جدید" : "ویرایش دسته‌بندی";
  const previewName = form.name.trim() || "نام دسته‌بندی";

  return (
    <div className="space-y-6">
      {/* ------------------------------ Header ------------------------------ */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href={LIST_HREF}
            aria-label="بازگشت به فهرست دسته‌بندی‌ها"
            className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)]"
          >
            <ArrowRight className="size-5" aria-hidden />
          </Link>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-[var(--text)] sm:text-2xl">{title}</h1>
            <p className="mt-0.5 truncate text-sm text-[var(--text-muted)]">
              {mode === "edit" && initial.name
                ? initial.name
                : "اطلاعات دسته‌بندی را تکمیل و ذخیره کنید"}
            </p>
          </div>
        </div>

        <div className="hidden items-center gap-2 lg:flex">
          {mode === "edit" && initial.slug ? (
            <a
              href={`/products?category=${encodeURIComponent(initial.slug)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-secondary)] transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)]"
            >
              <ExternalLink className="size-4" aria-hidden />
              مشاهده در فروشگاه
            </a>
          ) : null}
          <Link
            href={LIST_HREF}
            className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)]"
          >
            انصراف
          </Link>
          <SaveButton saving={saving} mode={mode} onClick={handleSave} />
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* ---------------------------- Main column --------------------------- */}
        <div className="space-y-6">
          <Card icon={FileText} title="اطلاعات پایه" description="نام، نامک و توضیحات دسته‌بندی">
            <div className="space-y-4">
              <div>
                <label htmlFor="cf-name" className={labelClass}>
                  نام دسته‌بندی
                  <Required />
                </label>
                <input
                  id="cf-name"
                  value={form.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  aria-invalid={!!errors.name}
                  autoFocus={mode === "create"}
                  className={inputClass}
                  placeholder="مثلاً لباس زیر زنانه"
                />
                <FieldError message={errors.name} />
              </div>

              <div>
                <label htmlFor="cf-slug" className={labelClass}>
                  نامک (Slug)
                  <Required />
                </label>
                <div
                  className={`flex items-stretch overflow-hidden rounded-lg border focus-within:border-[var(--primary)] focus-within:ring-2 focus-within:ring-[var(--primary)]/15 ${
                    errors.slug ? "border-[var(--destructive)]" : "border-[var(--border)]"
                  }`}
                  dir="ltr"
                >
                  <span className="hidden items-center bg-[var(--surface-secondary)] px-3 text-xs text-[var(--text-muted)] sm:flex">
                    /products?category=
                  </span>
                  <input
                    id="cf-slug"
                    value={form.slug}
                    onChange={(e) => {
                      set("slug", e.target.value);
                      setAutoSlug(false);
                    }}
                    aria-invalid={!!errors.slug}
                    className="min-w-0 flex-1 bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--text)] focus:outline-none"
                    placeholder="womens-underwear"
                  />
                </div>
                <FieldError message={errors.slug} />
                {!errors.slug ? (
                  <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                    {autoSlug
                      ? "به‌صورت خودکار از نام دسته‌بندی ساخته می‌شود."
                      : "آدرس صفحه این دسته‌بندی در فروشگاه."}
                  </p>
                ) : null}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="cf-desc" className="text-sm font-medium text-[var(--text)]">
                    توضیحات
                  </label>
                  <span className="text-[11px] tabular-nums text-[var(--text-muted)]">
                    {form.description.length.toLocaleString("fa-IR")} کاراکتر
                  </span>
                </div>
                <textarea
                  id="cf-desc"
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                  rows={5}
                  className={`${inputClass} resize-y leading-7`}
                  placeholder="توضیح کوتاهی درباره این دسته‌بندی بنویسید (اختیاری)..."
                />
              </div>
            </div>
          </Card>

          <Card
            icon={ImageIcon}
            title="تصویر دسته‌بندی"
            description="این تصویر در کارت دسته‌بندی و منوی فروشگاه نمایش داده می‌شود."
          >
            {form.image ? (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="size-40 shrink-0 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--background)]">
                  <img
                    src={form.image}
                    alt="پیش‌نمایش تصویر دسته‌بندی"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-col items-start gap-2">
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)]"
                  >
                    <Library className="size-4" aria-hidden />
                    تغییر تصویر
                  </button>
                  <button
                    type="button"
                    onClick={() => set("image", "")}
                    className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-medium text-[var(--destructive)] hover:bg-[var(--destructive-light)]"
                  >
                    <Trash2 className="size-4" aria-hidden />
                    حذف تصویر
                  </button>
                  <p className="text-xs text-[var(--text-muted)]">
                    تصویر مربعی با کیفیت مناسب بهترین نتیجه را دارد.
                  </p>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--background)] px-6 py-10 text-center transition-colors hover:border-[var(--primary)]/50 hover:bg-[var(--surface-secondary)]/40"
              >
                <span className="flex size-12 items-center justify-center rounded-xl bg-[var(--surface-secondary)] text-[var(--primary)]">
                  <ImageIcon className="size-6" aria-hidden />
                </span>
                <span className="text-sm font-semibold text-[var(--text)]">انتخاب تصویر</span>
                <span className="text-xs text-[var(--text-muted)]">
                  از کتابخانه رسانه انتخاب یا تصویر جدید آپلود کنید
                </span>
              </button>
            )}
          </Card>

          <Card
            icon={FolderTree}
            title="جایگاه در ساختار"
            description="مشخص کنید این دسته‌بندی اصلی است یا زیرمجموعه دسته دیگری قرار می‌گیرد."
          >
            {parentOptions.length > 6 ? (
              <div className="relative mb-3">
                <Search
                  className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-muted)]"
                  aria-hidden
                />
                <input
                  value={parentQuery}
                  onChange={(e) => setParentQuery(e.target.value)}
                  placeholder="جستجوی دسته والد..."
                  aria-label="جستجوی دسته والد"
                  className={`${inputClass} pr-10`}
                />
              </div>
            ) : null}

            <div
              role="radiogroup"
              aria-label="دسته‌بندی والد"
              className="max-h-72 space-y-1 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--background)] p-1.5"
            >
              {!pq ? (
                <ParentRow
                  selected={form.parentId === ""}
                  onSelect={() => set("parentId", "")}
                  label="بدون والد"
                  hint="به‌عنوان دسته اصلی نمایش داده می‌شود"
                  thumb={
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-secondary)] text-[var(--primary)]">
                      <FolderTree className="size-4" aria-hidden />
                    </span>
                  }
                />
              ) : null}
              {shownParents.map((p) => (
                <ParentRow
                  key={p.id}
                  selected={form.parentId === p.id}
                  onSelect={() => set("parentId", p.id)}
                  label={p.name}
                  hint={pq && p.trail.length > 1 ? p.trail.slice(0, -1).join(" ‹ ") : undefined}
                  indent={pq ? 0 : p.depth}
                  thumb={<CategoryThumb image={p.image} name={p.name} className="size-9" />}
                />
              ))}
              {pq && shownParents.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs text-[var(--text-muted)]">
                  دسته‌ای با این نام پیدا نشد
                </p>
              ) : null}
            </div>
            {mode === "edit" && children.length > 0 ? (
              <p className="mt-2 text-xs text-[var(--text-muted)]">
                خود این دسته‌بندی و زیرمجموعه‌هایش در این فهرست نمایش داده نمی‌شوند.
              </p>
            ) : null}
          </Card>
        </div>

        {/* ---------------------------- Side column --------------------------- */}
        <aside className="space-y-6 lg:sticky lg:top-20">
          <Card icon={Power} title="وضعیت و ترتیب">
            <div className="space-y-4">
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-3 transition-colors hover:border-[var(--primary)]/40">
                <span>
                  <span className="block text-sm font-medium text-[var(--text)]">
                    {form.isActive ? "فعال" : "غیرفعال"}
                  </span>
                  <span className="block text-[11px] text-[var(--text-muted)]">
                    {form.isActive
                      ? "در فروشگاه نمایش داده می‌شود"
                      : "از دید مشتریان پنهان است"}
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => set("isActive", e.target.checked)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden
                  className="relative h-5 w-9 shrink-0 rounded-full bg-[var(--border)] transition-colors peer-checked:bg-[var(--success)] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--primary)]/30 after:absolute after:top-0.5 after:right-0.5 after:size-4 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:-translate-x-4"
                />
              </label>

              <div>
                <label htmlFor="cf-sort" className={labelClass}>
                  <span className="inline-flex items-center gap-1.5">
                    <ListOrdered className="size-4 text-[var(--text-muted)]" aria-hidden />
                    ترتیب نمایش
                  </span>
                </label>
                <input
                  id="cf-sort"
                  inputMode="numeric"
                  dir="ltr"
                  value={form.sortOrder}
                  onChange={(e) =>
                    set("sortOrder", toEnglishDigits(e.target.value).replace(/[^\d]/g, ""))
                  }
                  aria-invalid={!!errors.sortOrder}
                  className={`${inputClass} text-right`}
                  placeholder="0"
                />
                <FieldError message={errors.sortOrder} />
                {!errors.sortOrder ? (
                  <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                    عدد کوچک‌تر، زودتر نمایش داده می‌شود.
                  </p>
                ) : null}
              </div>
            </div>
          </Card>

          <Card icon={Eye} title="پیش‌نمایش">
            <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--background)]">
              <div className="flex aspect-[4/3] items-center justify-center bg-[var(--surface-secondary)]">
                {form.image ? (
                  <img src={form.image} alt="" className="h-full w-full object-cover" />
                ) : (
                  <ImageIcon className="size-8 text-[var(--text-muted)]" aria-hidden />
                )}
              </div>
              <div className="space-y-2 p-3.5">
                <p className="truncate text-[11px] text-[var(--text-muted)]">
                  {selectedParent ? selectedParent.trail.join(" ‹ ") : "دسته اصلی"}
                </p>
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-bold text-[var(--text)]">{previewName}</p>
                  <CategoryStatusBadge active={form.isActive} />
                </div>
                {form.description.trim() ? (
                  <p className="line-clamp-2 text-xs leading-5 text-[var(--text-secondary)]">
                    {form.description.trim()}
                  </p>
                ) : null}
              </div>
            </div>
          </Card>

          {mode === "edit" && current ? (
            <Card icon={ListTree} title="محتوای این دسته">
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-xl bg-[var(--background)] px-3.5 py-2.5 text-sm">
                  <span className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
                    <Package className="size-4 text-[var(--text-muted)]" aria-hidden />
                    محصولات
                  </span>
                  <span className="font-bold tabular-nums text-[var(--text)]">
                    {current.productCount.toLocaleString("fa-IR")}
                  </span>
                </div>
                {children.length > 0 ? (
                  <ul className="space-y-1">
                    {children.map((c) => (
                      <li key={c.id}>
                        <Link
                          href={`/admin/categories/${c.id}/edit`}
                          className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm text-[var(--text-secondary)] transition-colors hover:bg-[var(--background)] hover:text-[var(--primary)]"
                        >
                          <CategoryThumb image={c.image} name={c.name} className="size-8" />
                          <span className="min-w-0 flex-1 truncate">{c.name}</span>
                          {!c.isActive ? (
                            <span className="text-[10px] text-[var(--text-muted)]">غیرفعال</span>
                          ) : null}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[var(--text-muted)]">این دسته زیرمجموعه‌ای ندارد.</p>
                )}
                <Link
                  href={`/admin/categories/new?parent=${current.id}`}
                  className="inline-flex text-xs font-medium text-[var(--primary)] hover:underline"
                >
                  + افزودن زیرمجموعه
                </Link>
              </div>
            </Card>
          ) : null}
        </aside>
      </div>

      {/* --------------------------- Bottom action bar -------------------------- */}
      <div className="sticky bottom-4 z-20 flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/95 px-4 py-3 shadow-[var(--shadow-soft-lg)] backdrop-blur">
        <span className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <span
            className={`size-2 rounded-full ${isDirty ? "bg-[var(--warning)]" : "bg-[var(--success)]"}`}
            aria-hidden
          />
          {isDirty ? "تغییرات ذخیره‌نشده" : "بدون تغییر"}
        </span>
        <div className="flex items-center gap-2">
          <Link
            href={LIST_HREF}
            className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)]"
          >
            انصراف
          </Link>
          <SaveButton saving={saving} mode={mode} onClick={handleSave} />
        </div>
      </div>

      <MediaPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        multiple={false}
        accept="image"
        title="انتخاب تصویر دسته‌بندی"
        onSelect={(items: MediaItem[]) => {
          if (items.length === 0) return;
          set("image", items[0]!.url);
        }}
      />
    </div>
  );
}

function ParentRow({
  selected,
  onSelect,
  label,
  hint,
  thumb,
  indent = 0,
}: {
  selected: boolean;
  onSelect: () => void;
  label: string;
  hint?: string;
  thumb: React.ReactNode;
  indent?: number;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      style={{ paddingInlineStart: `${indent * 20 + 10}px` }}
      className={`flex w-full items-center gap-3 rounded-lg border py-2 pe-3 text-right transition-colors ${
        selected
          ? "border-[var(--primary)] bg-[var(--surface)] ring-2 ring-[var(--primary)]/10"
          : "border-transparent hover:bg-[var(--surface)]"
      }`}
    >
      {thumb}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-[var(--text)]">{label}</span>
        {hint ? (
          <span className="block truncate text-[11px] text-[var(--text-muted)]">{hint}</span>
        ) : null}
      </span>
      <span
        aria-hidden
        className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
          selected
            ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]"
            : "border-[var(--border)] bg-[var(--surface)]"
        }`}
      >
        {selected ? <Check className="size-3" /> : null}
      </span>
    </button>
  );
}
