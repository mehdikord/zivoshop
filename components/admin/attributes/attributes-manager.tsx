"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Filter,
  GripVertical,
  Layers,
  Link2,
  ListPlus,
  Loader2,
  Lock,
  MousePointerClick,
  Package,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AttributeDialog } from "@/components/admin/attributes/attribute-dialog";
import {
  attributeApi,
  moveItem,
  normalizeHex,
  splitValueNames,
  type AdminAttribute,
  type AdminAttributeValue,
} from "@/components/admin/attributes/attribute-api";

const fa = (n: number) => formatNumber(n);
const DEFAULT_HEX = "#A06F39";

type ConfirmState =
  | { kind: "attribute"; attribute: AdminAttribute }
  | { kind: "value"; value: AdminAttributeValue; attribute: AdminAttribute };

/**
 * Admin «ویژگی‌های محصول»: dynamic attributes and their values.
 * Desktop: sortable attribute sidebar + detail panel. Mobile: attribute
 * chip rail above the same panel. The color attribute is built in (cannot
 * be deleted) and its values carry a hex code; other values are titles only.
 */
export function AttributesManager() {
  const [attributes, setAttributes] = useState<AdminAttribute[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [dialog, setDialog] = useState<{ attribute: AdminAttribute | null } | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [dragAttr, setDragAttr] = useState<string | null>(null);

  const load = useCallback(async (focusId?: string) => {
    setLoading(true);
    const res = await attributeApi<AdminAttribute[]>("/api/admin/attributes");
    setLoading(false);
    if (!res.success || !res.data) {
      setLoadError(true);
      return;
    }
    setLoadError(false);
    setAttributes(res.data);
    if (focusId) setSelectedId(focusId);
  }, []);

  // Initial load — state is only set once the request resolves.
  useEffect(() => {
    let cancelled = false;
    attributeApi<AdminAttribute[]>("/api/admin/attributes").then((res) => {
      if (cancelled) return;
      if (!res.success || !res.data) setLoadError(true);
      else setAttributes(res.data);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const selected = useMemo(() => {
    if (!attributes || attributes.length === 0) return null;
    return attributes.find((a) => a.id === selectedId) ?? attributes[0] ?? null;
  }, [attributes, selectedId]);

  const filtered = useMemo(() => {
    const q = query.trim();
    if (!attributes) return [];
    if (!q) return attributes;
    return attributes.filter((a) => a.name.includes(q) || a.values.some((v) => v.name.includes(q)));
  }, [attributes, query]);

  const totals = useMemo(() => {
    const list = attributes ?? [];
    return {
      attributes: list.length,
      values: list.reduce((n, a) => n + a.values.length, 0),
      selectable: list.filter((a) => a.isSelectable).length,
    };
  }, [attributes]);

  /** Replace one attribute in local state (optimistic updates). */
  const patchLocal = (id: string, patch: (a: AdminAttribute) => AdminAttribute) =>
    setAttributes((prev) => prev?.map((a) => (a.id === id ? patch(a) : a)) ?? prev);

  /* ------------------------------ Reordering ------------------------------ */
  const saveAttributeOrder = async (next: AdminAttribute[]) => {
    setAttributes(next);
    const res = await attributeApi("/api/admin/attributes", "PUT", { ids: next.map((a) => a.id) });
    if (!res.success) {
      toast.error(res.message ?? "ذخیره ترتیب ناموفق بود");
      void load();
    }
  };

  const moveAttribute = (id: string, delta: number) => {
    if (!attributes) return;
    const from = attributes.findIndex((a) => a.id === id);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= attributes.length) return;
    void saveAttributeOrder(moveItem(attributes, from, to));
  };

  /* -------------------------------- Flags --------------------------------- */
  const setFlag = async (attribute: AdminAttribute, key: "isSelectable" | "isFilterable", value: boolean) => {
    patchLocal(attribute.id, (a) => ({ ...a, [key]: value }));
    const res = await attributeApi(`/api/admin/attributes/${attribute.id}`, "PATCH", { [key]: value });
    if (!res.success) {
      patchLocal(attribute.id, (a) => ({ ...a, [key]: !value }));
      toast.error(res.message ?? "ذخیره تنظیمات ناموفق بود");
      return;
    }
    toast.success(
      key === "isSelectable"
        ? value
          ? `«${attribute.name}» هنگام خرید توسط مشتری انتخاب می‌شود`
          : `«${attribute.name}» فقط در مشخصات محصول نمایش داده می‌شود`
        : value
          ? `«${attribute.name}» در فیلترهای فروشگاه نمایش داده می‌شود`
          : `«${attribute.name}» از فیلترهای فروشگاه حذف شد`,
    );
  };

  /* -------------------------------- Delete -------------------------------- */
  const runDelete = async () => {
    if (!confirm) return false;
    if (confirm.kind === "attribute") {
      const res = await attributeApi(`/api/admin/attributes/${confirm.attribute.id}`, "DELETE");
      if (!res.success) {
        toast.error(res.message ?? "حذف ویژگی ناموفق بود");
        return false;
      }
      toast.success(`ویژگی «${confirm.attribute.name}» حذف شد`);
      setSelectedId(null);
      setConfirm(null);
      void load();
      return true;
    }
    const res = await attributeApi(`/api/admin/attribute-values/${confirm.value.id}`, "DELETE");
    if (!res.success) {
      toast.error(res.message ?? "حذف مقدار ناموفق بود");
      return false;
    }
    toast.success(res.message ?? "مقدار حذف شد");
    const { attribute, value } = confirm;
    patchLocal(attribute.id, (a) => ({ ...a, values: a.values.filter((v) => v.id !== value.id) }));
    setConfirm(null);
    return true;
  };

  /* -------------------------------- Render -------------------------------- */
  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[var(--shadow-gold)]">
            <SlidersHorizontal className="size-6" aria-hidden />
          </span>
          <div>
            <h1 className="text-xl font-bold text-text sm:text-2xl">ویژگی‌های محصول</h1>
            <p className="mt-0.5 text-sm text-text-muted">
              {attributes
                ? `${fa(totals.attributes)} ویژگی · ${fa(totals.values)} مقدار`
                : "در حال بارگذاری..."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            aria-label="به‌روزرسانی"
            title="به‌روزرسانی"
            className="flex size-10 items-center justify-center rounded-xl border border-border bg-surface text-text-secondary transition-colors hover:border-primary hover:text-primary disabled:opacity-60"
          >
            <RefreshCw className={cn("size-4", loading && "animate-spin")} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => setDialog({ attribute: null })}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground shadow-[var(--shadow-soft)] transition-colors hover:bg-primary-hover sm:flex-none"
          >
            <Plus className="size-4" aria-hidden />
            ویژگی جدید
          </button>
        </div>
      </div>

      {/* How it works */}
      <ol className="grid gap-2 rounded-2xl border border-border bg-surface p-3 text-xs text-text-secondary sm:grid-cols-3 sm:p-4">
        {[
          { icon: Layers, title: "ویژگی بسازید", text: "مثل رنگ، سایز یا جنس پارچه" },
          { icon: ListPlus, title: "مقادیر را اضافه کنید", text: "برای رنگ، کد رنگ هم ثبت می‌شود" },
          { icon: Link2, title: "به محصول متصل کنید", text: "در فرم ساخت و ویرایش محصول" },
        ].map((step, i) => (
          <li key={step.title} className="flex items-center gap-3 rounded-xl px-2 py-1.5">
            <span className="relative grid size-9 shrink-0 place-items-center rounded-xl bg-surface-secondary text-primary">
              <step.icon className="size-4" aria-hidden />
              <span className="absolute -top-1 -end-1 grid size-4 place-items-center rounded-full bg-gold text-[9px] font-bold text-primary">
                {fa(i + 1)}
              </span>
            </span>
            <span>
              <span className="block text-[13px] font-semibold text-text">{step.title}</span>
              <span className="block text-[11px] text-text-muted">{step.text}</span>
            </span>
          </li>
        ))}
      </ol>

      {loadError && !attributes ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-surface px-6 py-14 text-center">
          <AlertTriangle className="size-8 text-warning" aria-hidden />
          <p className="text-sm font-semibold text-text">دریافت ویژگی‌ها ناموفق بود</p>
          <button
            type="button"
            onClick={() => void load()}
            className="rounded-xl border border-border px-4 py-2 text-sm text-text-secondary hover:border-primary hover:text-primary"
          >
            تلاش دوباره
          </button>
        </div>
      ) : !attributes ? (
        <ManagerSkeleton />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          {/* -------- Attribute list: chip rail (mobile) / sidebar (desktop) -------- */}
          <nav aria-label="فهرست ویژگی‌ها" className="lg:hidden">
            <div className="scrollbar-hide -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6">
              {attributes.map((a) => {
                const active = selected?.id === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelectedId(a.id)}
                    aria-current={active ? "true" : undefined}
                    className={cn(
                      "flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] font-semibold whitespace-nowrap transition-colors",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-surface text-text-secondary hover:border-primary/50",
                    )}
                  >
                    {a.isColor ? <Palette className="size-3.5" aria-hidden /> : <Tag className="size-3.5" aria-hidden />}
                    {a.name}
                    <span
                      className={cn(
                        "rounded-full px-1.5 text-[10px] leading-5",
                        active ? "bg-white/15" : "bg-surface-secondary text-text-muted",
                      )}
                    >
                      {fa(a.values.length)}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setDialog({ attribute: null })}
                className="flex shrink-0 items-center gap-1.5 rounded-full border border-dashed border-border px-3.5 py-2 text-[13px] font-semibold text-text-muted hover:border-primary hover:text-primary"
              >
                <Plus className="size-3.5" aria-hidden />
                جدید
              </button>
            </div>
          </nav>

          <aside className="hidden overflow-hidden rounded-2xl border border-border bg-surface shadow-[var(--shadow-soft)] lg:sticky lg:top-20 lg:block">
            <div className="border-b border-border p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-text-muted" aria-hidden />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="جستجوی ویژگی یا مقدار..."
                  aria-label="جستجوی ویژگی"
                  className="w-full rounded-xl border border-border bg-background py-2 pr-9 pl-3 text-sm text-text placeholder:text-text-muted focus:border-primary focus:outline-none"
                />
              </div>
            </div>
            <ul className="max-h-[calc(100dvh-16rem)] space-y-1 overflow-y-auto p-2" aria-label="ویژگی‌ها">
              {filtered.map((a) => {
                const active = selected?.id === a.id;
                const canDrag = !query.trim();
                return (
                  <li
                    key={a.id}
                    draggable={canDrag}
                    onDragStart={(e) => {
                      setDragAttr(a.id);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    onDragOver={(e) => {
                      if (dragAttr && dragAttr !== a.id) e.preventDefault();
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (!dragAttr || dragAttr === a.id) return;
                      const from = attributes.findIndex((x) => x.id === dragAttr);
                      const to = attributes.findIndex((x) => x.id === a.id);
                      setDragAttr(null);
                      void saveAttributeOrder(moveItem(attributes, from, to));
                    }}
                    onDragEnd={() => setDragAttr(null)}
                    className={cn(dragAttr === a.id && "opacity-40")}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(a.id)}
                      aria-current={active ? "true" : undefined}
                      className={cn(
                        "group flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-start transition-colors",
                        active ? "bg-surface-secondary ring-1 ring-primary/20" : "hover:bg-surface-secondary/60",
                      )}
                    >
                      {canDrag ? (
                        <GripVertical className="size-4 shrink-0 cursor-grab text-text-muted/50 group-hover:text-text-muted" aria-hidden />
                      ) : null}
                      <AttributeGlyph attribute={a} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className={cn("truncate text-sm font-semibold", active ? "text-primary" : "text-text")}>
                            {a.name}
                          </span>
                          {a.isSystem ? <Lock className="size-3 shrink-0 text-gold-dark" aria-label="ویژگی ثابت" /> : null}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-text-muted">
                          {fa(a.values.length)} مقدار · {fa(a.productCount)} محصول
                        </span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-1" aria-hidden>
                        <FlagDot on={a.isSelectable} title="انتخاب توسط مشتری" />
                        <FlagDot on={a.isFilterable} title="فیلتر" tone="gold" />
                      </span>
                    </button>
                  </li>
                );
              })}
              {filtered.length === 0 ? (
                <li className="px-3 py-8 text-center text-xs text-text-muted">ویژگی‌ای پیدا نشد.</li>
              ) : null}
            </ul>
            <div className="flex items-center gap-3 border-t border-border px-4 py-2.5 text-[10px] text-text-muted">
              <span className="inline-flex items-center gap-1"><FlagDot on title="" /> انتخاب توسط مشتری</span>
              <span className="inline-flex items-center gap-1"><FlagDot on tone="gold" title="" /> فیلتر</span>
            </div>
          </aside>

          {/* ----------------------------- Detail panel ----------------------------- */}
          {selected ? (
            <AttributePanel
              key={selected.id}
              attribute={selected}
              index={attributes.findIndex((a) => a.id === selected.id)}
              total={attributes.length}
              onMove={(delta) => moveAttribute(selected.id, delta)}
              onEdit={() => setDialog({ attribute: selected })}
              onDelete={() => setConfirm({ kind: "attribute", attribute: selected })}
              onFlag={(key, value) => void setFlag(selected, key, value)}
              onValuesChange={(values) => patchLocal(selected.id, (a) => ({ ...a, values }))}
              onDeleteValue={(value) => setConfirm({ kind: "value", value, attribute: selected })}
            />
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-surface px-6 py-16 text-center">
              <Layers className="size-8 text-text-muted" aria-hidden />
              <p className="text-sm font-semibold text-text">هنوز ویژگی‌ای ساخته نشده است</p>
              <button
                type="button"
                onClick={() => setDialog({ attribute: null })}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm text-primary-foreground"
              >
                <Plus className="size-4" aria-hidden />
                ساخت اولین ویژگی
              </button>
            </div>
          )}
        </div>
      )}

      {dialog ? (
        <AttributeDialog
          key={dialog.attribute?.id ?? "new"}
          open
          attribute={dialog.attribute}
          onOpenChange={(open) => !open && setDialog(null)}
          onSaved={(id) => {
            setDialog(null);
            void load(id);
          }}
        />
      ) : null}

      <ConfirmDeleteDialog state={confirm} onCancel={() => setConfirm(null)} onConfirm={runDelete} />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Detail panel                                */
/* -------------------------------------------------------------------------- */

function AttributePanel({
  attribute,
  index,
  total,
  onMove,
  onEdit,
  onDelete,
  onFlag,
  onValuesChange,
  onDeleteValue,
}: {
  attribute: AdminAttribute;
  index: number;
  total: number;
  onMove: (delta: number) => void;
  onEdit: () => void;
  onDelete: () => void;
  onFlag: (key: "isSelectable" | "isFilterable", value: boolean) => void;
  onValuesChange: (values: AdminAttributeValue[]) => void;
  onDeleteValue: (value: AdminAttributeValue) => void;
}) {
  const [valueQuery, setValueQuery] = useState("");
  const [dragValue, setDragValue] = useState<string | null>(null);
  const [overValue, setOverValue] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const values = attribute.values;
  const q = valueQuery.trim();
  const shown = q ? values.filter((v) => v.name.includes(q) || (v.hex ?? "").toLowerCase().includes(q.toLowerCase())) : values;
  const canReorder = !q;

  const saveValueOrder = async (next: AdminAttributeValue[]) => {
    const previous = values;
    onValuesChange(next);
    const res = await attributeApi(`/api/admin/attributes/${attribute.id}/values`, "PUT", {
      ids: next.map((v) => v.id),
    });
    if (!res.success) {
      onValuesChange(previous);
      toast.error(res.message ?? "ذخیره ترتیب ناموفق بود");
    }
  };

  const moveValue = (id: string, delta: number) => {
    const from = values.findIndex((v) => v.id === id);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= values.length) return;
    void saveValueOrder(moveItem(values, from, to));
  };

  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-[var(--shadow-soft)]" aria-labelledby="attr-panel-title">
      {/* Head */}
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <AttributeGlyph attribute={attribute} large />
          <div className="min-w-0">
            <h2 id="attr-panel-title" className="flex flex-wrap items-center gap-2 text-lg font-bold text-text">
              {attribute.name}
              {attribute.isSystem ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-gold-light/50 px-2 py-0.5 text-[10px] font-bold text-gold-dark">
                  <Lock className="size-3" aria-hidden />
                  ویژگی ثابت
                </span>
              ) : null}
            </h2>
            <p className="mt-0.5 text-xs text-text-muted">
              {attribute.isColor
                ? "مقادیر این ویژگی علاوه بر عنوان، کد رنگ هم دارند و در فروشگاه به شکل نمونه رنگ نمایش داده می‌شوند."
                : "مقادیر این ویژگی فقط عنوان دارند."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="flex items-center rounded-xl border border-border" role="group" aria-label="ترتیب نمایش ویژگی">
            <IconButton label="انتقال به بالا" disabled={index <= 0} onClick={() => onMove(-1)}>
              <ChevronUp className="size-4" />
            </IconButton>
            <span className="h-5 w-px bg-border" aria-hidden />
            <IconButton label="انتقال به پایین" disabled={index >= total - 1} onClick={() => onMove(1)}>
              <ChevronDown className="size-4" />
            </IconButton>
          </div>
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border px-3 text-xs font-medium text-text-secondary transition-colors hover:border-primary hover:text-primary"
          >
            <Pencil className="size-3.5" aria-hidden />
            ویرایش
          </button>
          <button
            type="button"
            onClick={onDelete}
            disabled={attribute.isSystem}
            title={attribute.isSystem ? "ویژگی ثابت سیستم قابل حذف نیست" : "حذف ویژگی"}
            aria-label={attribute.isSystem ? "ویژگی ثابت سیستم قابل حذف نیست" : "حذف ویژگی"}
            className="grid size-9 place-items-center rounded-xl border border-border text-text-muted transition-colors hover:border-destructive hover:bg-destructive-light hover:text-destructive disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-border disabled:hover:bg-transparent disabled:hover:text-text-muted"
          >
            {attribute.isSystem ? <Lock className="size-4" aria-hidden /> : <Trash2 className="size-4" aria-hidden />}
          </button>
        </div>
      </header>

      {/* Stats + settings */}
      <div className="grid gap-3 border-b border-border bg-surface-secondary/25 px-4 py-4 sm:grid-cols-2 sm:px-5 min-[1700px]:grid-cols-4">
        <Stat icon={ListPlus} label="مقادیر" value={fa(values.length)} />
        <Stat icon={Package} label="محصولات متصل" value={fa(attribute.productCount)} />
        <SettingToggle
          icon={MousePointerClick}
          label="انتخاب توسط مشتری"
          hint={attribute.isSelectable ? "هنگام خرید انتخاب می‌شود" : "فقط در مشخصات"}
          checked={attribute.isSelectable}
          onChange={(v) => onFlag("isSelectable", v)}
        />
        <SettingToggle
          icon={Filter}
          label="فیلتر فروشگاه"
          hint={attribute.isFilterable ? "در فیلترها نمایش داده می‌شود" : "در فیلترها نیست"}
          checked={attribute.isFilterable}
          onChange={(v) => onFlag("isFilterable", v)}
        />
      </div>

      {/* Add values */}
      <div className="border-b border-border px-4 py-4 sm:px-5">
        <AddValueForm attribute={attribute} onAdded={(created) => onValuesChange([...values, ...created])} />
      </div>

      {/* Values */}
      <div className="px-4 py-4 sm:px-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-text">
            مقادیر «{attribute.name}»
            <span className="ms-1.5 text-xs font-normal text-text-muted">({fa(values.length)})</span>
          </h3>
          {values.length > 8 ? (
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-text-muted" aria-hidden />
              <input
                value={valueQuery}
                onChange={(e) => setValueQuery(e.target.value)}
                placeholder="جستجوی مقدار..."
                aria-label="جستجوی مقدار"
                className="w-full rounded-xl border border-border bg-background py-1.5 pr-8 pl-3 text-xs text-text placeholder:text-text-muted focus:border-primary focus:outline-none"
              />
            </div>
          ) : null}
        </div>

        {values.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border px-6 py-10 text-center">
            <ListPlus className="size-7 text-text-muted" aria-hidden />
            <p className="text-sm font-medium text-text">هنوز مقداری اضافه نشده است</p>
            <p className="text-xs text-text-muted">از فرم بالا اولین مقدار را اضافه کنید.</p>
          </div>
        ) : shown.length === 0 ? (
          <p className="py-8 text-center text-xs text-text-muted">مقداری با «{q}» پیدا نشد.</p>
        ) : (
          <ul className={cn("grid gap-2", attribute.isColor ? "sm:grid-cols-2 2xl:grid-cols-3" : "sm:grid-cols-2 xl:grid-cols-3")}>
            {shown.map((value) => {
              const position = values.findIndex((v) => v.id === value.id);
              return (
                <li
                  key={value.id}
                  draggable={canReorder && editingId !== value.id}
                  onDragStart={(e) => {
                    setDragValue(value.id);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragOver={(e) => {
                    if (!dragValue || dragValue === value.id) return;
                    e.preventDefault();
                    if (overValue !== value.id) setOverValue(value.id);
                  }}
                  onDragLeave={() => setOverValue((cur) => (cur === value.id ? null : cur))}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragValue && dragValue !== value.id) {
                      const from = values.findIndex((v) => v.id === dragValue);
                      void saveValueOrder(moveItem(values, from, position));
                    }
                    setDragValue(null);
                    setOverValue(null);
                  }}
                  onDragEnd={() => {
                    setDragValue(null);
                    setOverValue(null);
                  }}
                  className={cn(
                    "rounded-xl transition-all",
                    dragValue === value.id && "opacity-40",
                    overValue === value.id && dragValue !== value.id && "ring-2 ring-gold-dark",
                  )}
                >
                  <ValueRow
                    attribute={attribute}
                    value={value}
                    editing={editingId === value.id}
                    canReorder={canReorder}
                    isFirst={position === 0}
                    isLast={position === values.length - 1}
                    onStartEdit={() => setEditingId(value.id)}
                    onStopEdit={() => setEditingId(null)}
                    onSaved={(next) => {
                      onValuesChange(values.map((v) => (v.id === next.id ? next : v)));
                      setEditingId(null);
                    }}
                    onMove={(delta) => moveValue(value.id, delta)}
                    onDelete={() => onDeleteValue(value)}
                  />
                </li>
              );
            })}
          </ul>
        )}

        {values.length > 1 && canReorder ? (
          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-text-muted">
            <GripVertical className="size-3.5" aria-hidden />
            ترتیب مقادیر در فروشگاه همین ترتیب است — برای جابجایی، بکشید و رها کنید یا از فلش‌ها استفاده کنید.
          </p>
        ) : null}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface-secondary/25 px-4 py-3 text-xs text-text-muted sm:px-5">
        <span>برای استفاده، این ویژگی را در فرم محصول انتخاب کنید.</span>
        <Link href="/admin/products/new" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
          <Plus className="size-3.5" aria-hidden />
          افزودن محصول
        </Link>
      </footer>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 Add values                                 */
/* -------------------------------------------------------------------------- */

function AddValueForm({
  attribute,
  onAdded,
}: {
  attribute: AdminAttribute;
  onAdded: (created: AdminAttributeValue[]) => void;
}) {
  const [name, setName] = useState("");
  const [hex, setHex] = useState(DEFAULT_HEX);
  const [hexText, setHexText] = useState(DEFAULT_HEX);
  const [error, setError] = useState<{ field: "name" | "hex"; message: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  const names = attribute.isColor ? [] : splitValueNames(name);
  const isBulk = names.length > 1;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.replace(/\s+/g, " ").trim();
    if (!trimmed) {
      setError({ field: "name", message: "عنوان مقدار را وارد کنید" });
      nameRef.current?.focus();
      return;
    }
    let body: Record<string, unknown>;
    if (attribute.isColor) {
      const normalized = normalizeHex(hexText);
      if (!normalized) {
        setError({ field: "hex", message: "کد رنگ معتبر نیست (مثلاً #A06F39)" });
        return;
      }
      body = { name: trimmed, hex: normalized };
    } else {
      body = isBulk ? { names } : { name: trimmed };
    }

    setSaving(true);
    const res = await attributeApi<{ created: AdminAttributeValue[]; skipped: string[] }>(
      `/api/admin/attributes/${attribute.id}/values`,
      "POST",
      body,
    );
    setSaving(false);
    if (!res.success || !res.data) {
      setError({ field: res.field === "hex" ? "hex" : "name", message: res.message ?? "افزودن ناموفق بود" });
      return;
    }
    onAdded(res.data.created);
    toast.success(res.message ?? "اضافه شد", {
      description:
        res.data.skipped.length > 0 ? `تکراری و نادیده گرفته شد: ${res.data.skipped.join("، ")}` : undefined,
    });
    setName("");
    setError(null);
    nameRef.current?.focus();
  };

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor="new-value" className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-text">
        <ListPlus className="size-4 text-primary" aria-hidden />
        افزودن مقدار جدید
      </label>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <input
            id="new-value"
            ref={nameRef}
            value={name}
            maxLength={attribute.isColor ? 100 : 2000}
            onChange={(e) => {
              setName(e.target.value);
              if (error?.field === "name") setError(null);
            }}
            aria-invalid={error?.field === "name"}
            placeholder={attribute.isColor ? "عنوان رنگ، مثلاً شکلاتی" : "مثلاً XL — یا چند مقدار با کاما: S، M، L"}
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-text placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none aria-[invalid=true]:border-destructive"
          />
        </div>

        {attribute.isColor ? (
          <div
            className={cn(
              "flex items-center gap-2 rounded-xl border bg-background py-1 ps-1 pe-2 focus-within:border-primary",
              error?.field === "hex" ? "border-destructive" : "border-border",
            )}
          >
            <label className="relative size-9 shrink-0 cursor-pointer overflow-hidden rounded-lg ring-1 ring-black/10" title="انتخاب رنگ">
              <span className="absolute inset-0" style={{ backgroundColor: normalizeHex(hexText) ?? hex }} aria-hidden />
              <input
                type="color"
                value={hex}
                onChange={(e) => {
                  setHex(e.target.value);
                  setHexText(e.target.value.toUpperCase());
                  if (error?.field === "hex") setError(null);
                }}
                className="absolute inset-0 cursor-pointer opacity-0"
                aria-label="انتخاب رنگ از پالت"
              />
            </label>
            <input
              value={hexText}
              onChange={(e) => {
                setHexText(e.target.value);
                const n = normalizeHex(e.target.value);
                if (n) setHex(n);
                if (error?.field === "hex") setError(null);
              }}
              dir="ltr"
              maxLength={7}
              aria-label="کد رنگ"
              aria-invalid={error?.field === "hex"}
              className="w-[5.5rem] bg-transparent font-mono text-sm text-text uppercase focus:outline-none"
            />
          </div>
        ) : null}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-[2.65rem] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
        >
          {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Plus className="size-4" aria-hidden />}
          {isBulk ? `افزودن ${fa(names.length)} مقدار` : "افزودن"}
        </button>
      </div>
      {error ? (
        <p role="alert" className="mt-1.5 text-xs text-destructive">
          {error.message}
        </p>
      ) : (
        <p className="mt-1.5 text-[11px] text-text-muted">
          {attribute.isColor
            ? "عنوان و کد رنگ را وارد کنید؛ رنگ را از پالت انتخاب کنید یا کد Hex را بنویسید."
            : "برای افزودن چند مقدار یکجا، آن‌ها را با کاما (،) جدا کنید. مقادیر تکراری نادیده گرفته می‌شوند."}
        </p>
      )}
      {isBulk ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {names.slice(0, 30).map((n) => (
            <span key={n} className="rounded-lg bg-surface-secondary px-2 py-0.5 text-[11px] font-medium text-text-secondary">
              {n}
            </span>
          ))}
        </div>
      ) : null}
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Value row                                 */
/* -------------------------------------------------------------------------- */

function ValueRow({
  attribute,
  value,
  editing,
  canReorder,
  isFirst,
  isLast,
  onStartEdit,
  onStopEdit,
  onSaved,
  onMove,
  onDelete,
}: {
  attribute: AdminAttribute;
  value: AdminAttributeValue;
  editing: boolean;
  canReorder: boolean;
  isFirst: boolean;
  isLast: boolean;
  onStartEdit: () => void;
  onStopEdit: () => void;
  onSaved: (value: AdminAttributeValue) => void;
  onMove: (delta: number) => void;
  onDelete: () => void;
}) {
  const [name, setName] = useState(value.name);
  const [hexText, setHexText] = useState(value.hex ?? DEFAULT_HEX);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const trimmed = name.replace(/\s+/g, " ").trim();
    if (!trimmed) {
      setError("عنوان نمی‌تواند خالی باشد");
      return;
    }
    const body: Record<string, unknown> = { name: trimmed };
    if (attribute.isColor) {
      const normalized = normalizeHex(hexText);
      if (!normalized) {
        setError("کد رنگ معتبر نیست");
        return;
      }
      body.hex = normalized;
    }
    if (trimmed === value.name && (!attribute.isColor || body.hex === value.hex)) {
      onStopEdit();
      return;
    }
    setSaving(true);
    const res = await attributeApi<{ id: string; name: string; hex: string | null }>(
      `/api/admin/attribute-values/${value.id}`,
      "PATCH",
      body,
    );
    setSaving(false);
    if (!res.success || !res.data) {
      setError(res.message ?? "ذخیره ناموفق بود");
      return;
    }
    toast.success("مقدار به‌روزرسانی شد");
    onSaved({ ...value, name: res.data.name, hex: res.data.hex });
  };

  const cancel = () => {
    setName(value.name);
    setHexText(value.hex ?? DEFAULT_HEX);
    setError(null);
    onStopEdit();
  };

  if (editing) {
    const preview = normalizeHex(hexText);
    return (
      <div className="rounded-xl border border-primary/40 bg-surface p-2.5 ring-2 ring-primary/10">
        <div className="flex items-center gap-2">
          {attribute.isColor ? (
            <label className="relative size-9 shrink-0 cursor-pointer overflow-hidden rounded-lg ring-1 ring-black/10" title="انتخاب رنگ">
              <span className="absolute inset-0" style={{ backgroundColor: preview ?? value.hex ?? DEFAULT_HEX }} aria-hidden />
              <input
                type="color"
                value={preview ?? value.hex ?? DEFAULT_HEX}
                onChange={(e) => setHexText(e.target.value.toUpperCase())}
                className="absolute inset-0 cursor-pointer opacity-0"
                aria-label="انتخاب رنگ"
              />
            </label>
          ) : null}
          <input
            autoFocus
            value={name}
            maxLength={100}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void save();
              }
              if (e.key === "Escape") cancel();
            }}
            aria-label="عنوان مقدار"
            className="min-w-0 flex-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm text-text focus:border-primary focus:outline-none"
          />
        </div>
        {attribute.isColor ? (
          <input
            value={hexText}
            onChange={(e) => {
              setHexText(e.target.value);
              setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void save();
              }
              if (e.key === "Escape") cancel();
            }}
            dir="ltr"
            maxLength={7}
            aria-label="کد رنگ"
            className="mt-2 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 font-mono text-xs text-text uppercase focus:border-primary focus:outline-none"
          />
        ) : null}
        {error ? <p role="alert" className="mt-1.5 text-[11px] text-destructive">{error}</p> : null}
        <div className="mt-2 flex justify-end gap-1.5">
          <button
            type="button"
            onClick={cancel}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs text-text-secondary hover:bg-surface-secondary"
          >
            <X className="size-3.5" aria-hidden />
            انصراف
          </button>
          <button
            type="button"
            onClick={() => void save()}
            disabled={saving}
            className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-xs text-primary-foreground disabled:opacity-60"
          >
            {saving ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Check className="size-3.5" aria-hidden />}
            ذخیره
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="group flex items-center gap-2 rounded-xl border border-border bg-background px-2 py-2 transition-colors hover:border-primary/30">
      {canReorder ? (
        <span className="hidden cursor-grab text-text-muted/40 group-hover:text-text-muted sm:block" aria-hidden>
          <GripVertical className="size-4" />
        </span>
      ) : null}
      {attribute.isColor ? (
        <span
          className="size-8 shrink-0 rounded-lg shadow-inner ring-1 ring-black/10"
          style={{ backgroundColor: value.hex ?? undefined }}
          aria-hidden
        />
      ) : (
        <span className="grid h-8 min-w-8 shrink-0 place-items-center rounded-lg bg-surface-secondary px-1.5 text-[11px] font-bold text-text-secondary">
          {value.name.slice(0, 3)}
        </span>
      )}
      <button type="button" onClick={onStartEdit} className="min-w-0 flex-1 text-start" title="ویرایش">
        <span className="block truncate text-sm font-medium text-text">{value.name}</span>
        <span className="flex items-center gap-1.5 text-[10px] text-text-muted">
          {attribute.isColor && value.hex ? <span dir="ltr" className="font-mono">{value.hex}</span> : null}
          {attribute.isColor && value.hex ? <span aria-hidden>·</span> : null}
          <span>{value.productCount > 0 ? `${fa(value.productCount)} محصول` : "بدون محصول"}</span>
        </span>
      </button>
      <div className="flex shrink-0 items-center gap-0.5">
        {canReorder ? (
          <div className="flex flex-col" role="group" aria-label={`ترتیب ${value.name}`}>
            <button
              type="button"
              onClick={() => onMove(-1)}
              disabled={isFirst}
              aria-label={`انتقال ${value.name} به قبل`}
              className="grid h-4 w-6 place-items-center rounded text-text-muted hover:bg-surface-secondary hover:text-primary disabled:opacity-25"
            >
              <ChevronUp className="size-3.5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => onMove(1)}
              disabled={isLast}
              aria-label={`انتقال ${value.name} به بعد`}
              className="grid h-4 w-6 place-items-center rounded text-text-muted hover:bg-surface-secondary hover:text-primary disabled:opacity-25"
            >
              <ChevronDown className="size-3.5" aria-hidden />
            </button>
          </div>
        ) : null}
        <button
          type="button"
          onClick={onStartEdit}
          aria-label={`ویرایش ${value.name}`}
          className="grid size-8 place-items-center rounded-lg text-text-muted transition-colors hover:bg-surface-secondary hover:text-primary"
        >
          <Pencil className="size-3.5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`حذف ${value.name}`}
          className="grid size-8 place-items-center rounded-lg text-text-muted transition-colors hover:bg-destructive-light hover:text-destructive"
        >
          <Trash2 className="size-3.5" aria-hidden />
        </button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Small pieces                                */
/* -------------------------------------------------------------------------- */

function AttributeGlyph({ attribute, large }: { attribute: AdminAttribute; large?: boolean }) {
  const size = large ? "size-11 rounded-2xl" : "size-9 rounded-xl";
  if (attribute.isColor) {
    const swatches = attribute.values.filter((v) => v.hex).slice(0, 4);
    return (
      <span className={cn("relative grid shrink-0 grid-cols-2 gap-0.5 overflow-hidden bg-surface-secondary p-1 ring-1 ring-border", size)} aria-hidden>
        {swatches.length > 0 ? (
          swatches.map((v) => <span key={v.id} className="rounded-[3px]" style={{ backgroundColor: v.hex ?? undefined }} />)
        ) : (
          <Palette className="col-span-2 m-auto size-4 text-text-muted" />
        )}
      </span>
    );
  }
  return (
    <span className={cn("grid shrink-0 place-items-center bg-surface-secondary text-primary", size)} aria-hidden>
      <Tag className={large ? "size-5" : "size-4"} />
    </span>
  );
}

function FlagDot({ on, title, tone = "primary" }: { on: boolean; title: string; tone?: "primary" | "gold" }) {
  return (
    <span
      title={title}
      className={cn(
        "size-1.5 rounded-full",
        on ? (tone === "gold" ? "bg-gold-dark" : "bg-success") : "bg-border",
      )}
    />
  );
}

function Stat({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2.5">
      <span className="grid size-9 place-items-center rounded-lg bg-surface-secondary text-primary">
        <Icon className="size-4" />
      </span>
      <span>
        <span className="block text-[11px] text-text-muted">{label}</span>
        <span className="block text-base font-bold text-text">{value}</span>
      </span>
    </div>
  );
}

function SettingToggle({
  icon: Icon,
  label,
  hint,
  checked,
  onChange,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  hint: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2.5 transition-colors hover:border-primary/30">
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", checked ? "bg-primary text-primary-foreground" : "bg-surface-secondary text-text-muted")}>
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-text">{label}</span>
        <span className="block truncate text-[11px] text-text-muted">{hint}</span>
      </span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </label>
  );
}

function IconButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-9 place-items-center text-text-muted transition-colors hover:text-primary disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function ConfirmDeleteDialog({
  state,
  onCancel,
  onConfirm,
}: {
  state: ConfirmState | null;
  onCancel: () => void;
  onConfirm: () => Promise<boolean>;
}) {
  const [busy, setBusy] = useState(false);
  if (!state) return null;

  const isAttr = state.kind === "attribute";
  const name = isAttr ? state.attribute.name : state.value.name;
  const products = isAttr ? state.attribute.productCount : state.value.productCount;
  const valueCount = isAttr ? state.attribute.values.length : 0;

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onCancel()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="items-center text-center sm:text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-destructive-light text-destructive">
            <Trash2 className="size-5" aria-hidden />
          </span>
          <DialogTitle className="text-base font-bold">
            {isAttr ? `حذف ویژگی «${name}»؟` : `حذف «${name}» از «${state.attribute.name}»؟`}
          </DialogTitle>
          <DialogDescription className="text-sm leading-7 text-text-secondary">
            {isAttr
              ? `این ویژگی${valueCount > 0 ? ` و ${fa(valueCount)} مقدارش` : ""} برای همیشه حذف می‌شود.`
              : "این مقدار برای همیشه حذف می‌شود."}
            {products > 0 ? (
              <span className="mt-2 flex items-center justify-center gap-1.5 rounded-xl bg-warning-light px-3 py-2 text-xs font-medium text-warning">
                <AlertTriangle className="size-4 shrink-0" aria-hidden />
                از {fa(products)} محصول هم جدا می‌شود. سفارش‌های قبلی تغییری نمی‌کنند.
              </span>
            ) : null}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-xl border border-border px-5 py-2 text-sm font-medium text-text-secondary hover:bg-surface-secondary"
          >
            انصراف
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await onConfirm();
              setBusy(false);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-destructive px-5 py-2 text-sm font-medium text-white hover:bg-destructive/90 disabled:opacity-60"
          >
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Trash2 className="size-4" aria-hidden />}
            بله، حذف شود
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ManagerSkeleton() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]" aria-hidden>
      <div className="hidden space-y-2 rounded-2xl border border-border bg-surface p-3 lg:block">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-14 animate-pulse rounded-xl bg-surface-secondary/70" />
        ))}
      </div>
      <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <div className="h-10 w-1/3 animate-pulse rounded-xl bg-surface-secondary/70" />
        <div className="grid gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-14 animate-pulse rounded-xl bg-surface-secondary/70" />
          ))}
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-secondary/70" />
          ))}
        </div>
      </div>
    </div>
  );
}
