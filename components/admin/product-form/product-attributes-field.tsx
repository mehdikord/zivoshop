"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  ExternalLink,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { formatNumber } from "@/lib/format";
import { isLightColor } from "@/lib/attributes";
import { cn } from "@/lib/utils";
import {
  attributeApi,
  normalizeHex,
  splitValueNames,
  type AdminAttribute,
  type AdminAttributeValue,
} from "@/components/admin/attributes/attribute-api";

const fa = (n: number) => formatNumber(n);

/**
 * Product form: link attribute values (رنگ، سایز، ...) to the product.
 * Every attribute defined in «ویژگی‌های محصول» is listed; values can be
 * added inline, and chosen values of customer-selectable attributes can be
 * marked as sold out (struck out on the product page).
 */
export function ProductAttributesField({
  attributes,
  selected,
  unavailable,
  loading,
  onChange,
  onAttributesChange,
  onReload,
}: {
  attributes: AdminAttribute[];
  selected: string[];
  unavailable: string[];
  loading: boolean;
  onChange: (selected: string[], unavailable: string[]) => void;
  onAttributesChange: (attributes: AdminAttribute[]) => void;
  onReload: () => void;
}) {
  if (attributes.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border-2 border-dashed border-[var(--border)] bg-[var(--background)] px-6 py-10 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-[var(--surface-secondary)] text-[var(--primary)]">
          <SlidersHorizontal className="size-5" aria-hidden />
        </span>
        <p className="text-sm font-medium text-[var(--text)]">هنوز ویژگی‌ای تعریف نشده است</p>
        <Link
          href="/admin/product-attributes"
          target="_blank"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--primary)] hover:underline"
        >
          ساخت ویژگی در بخش «ویژگی‌های محصول»
          <ExternalLink className="size-3.5" aria-hidden />
        </Link>
      </div>
    );
  }

  const selectedSet = new Set(selected);
  const unavailableSet = new Set(unavailable);

  const setValues = (attribute: AdminAttribute, ids: string[]) => {
    const own = new Set(attribute.values.map((v) => v.id));
    const others = selected.filter((id) => !own.has(id));
    const next = [...others, ...ids];
    onChange(next, unavailable.filter((id) => next.includes(id)));
  };

  const toggle = (id: string) => {
    if (selectedSet.has(id)) {
      onChange(
        selected.filter((x) => x !== id),
        unavailable.filter((x) => x !== id),
      );
    } else {
      onChange([...selected, id], unavailable);
    }
  };

  const toggleAvailability = (id: string) =>
    onChange(selected, unavailableSet.has(id) ? unavailable.filter((x) => x !== id) : [...unavailable, id]);

  const addValues = (attribute: AdminAttribute, created: AdminAttributeValue[]) => {
    onAttributesChange(
      attributes.map((a) => (a.id === attribute.id ? { ...a, values: [...a.values, ...created] } : a)),
    );
    onChange([...selected, ...created.map((v) => v.id)], unavailable);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--surface-secondary)]/50 px-3 py-2 text-[11px] text-[var(--text-muted)]">
        <span>
          مقادیر هر ویژگی را برای این محصول انتخاب کنید. ویژگی‌های «انتخابی» هنگام خرید توسط مشتری انتخاب می‌شوند.
        </span>
        <span className="flex items-center gap-3">
          <button
            type="button"
            onClick={onReload}
            disabled={loading}
            className="inline-flex items-center gap-1 font-medium text-[var(--text-secondary)] hover:text-[var(--primary)] disabled:opacity-50"
          >
            <RefreshCw className={cn("size-3.5", loading && "animate-spin")} aria-hidden />
            به‌روزرسانی
          </button>
          <Link
            href="/admin/product-attributes"
            target="_blank"
            className="inline-flex items-center gap-1 font-medium text-[var(--primary)] hover:underline"
          >
            مدیریت ویژگی‌ها
            <ExternalLink className="size-3.5" aria-hidden />
          </Link>
        </span>
      </div>

      {attributes.map((attribute) => (
        <AttributeBlock
          key={attribute.id}
          attribute={attribute}
          selectedSet={selectedSet}
          unavailableSet={unavailableSet}
          onToggle={toggle}
          onSetAll={(ids) => setValues(attribute, ids)}
          onToggleAvailability={toggleAvailability}
          onAdded={(created) => addValues(attribute, created)}
        />
      ))}
    </div>
  );
}

function AttributeBlock({
  attribute,
  selectedSet,
  unavailableSet,
  onToggle,
  onSetAll,
  onToggleAvailability,
  onAdded,
}: {
  attribute: AdminAttribute;
  selectedSet: Set<string>;
  unavailableSet: Set<string>;
  onToggle: (id: string) => void;
  onSetAll: (ids: string[]) => void;
  onToggleAvailability: (id: string) => void;
  onAdded: (created: AdminAttributeValue[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);

  const chosen = attribute.values.filter((v) => selectedSet.has(v.id));
  const q = query.trim();
  const shown = q ? attribute.values.filter((v) => v.name.includes(q)) : attribute.values;
  const allSelected = attribute.values.length > 0 && chosen.length === attribute.values.length;

  return (
    <fieldset
      className={cn(
        "rounded-xl border p-3.5 transition-colors sm:p-4",
        chosen.length > 0 ? "border-[var(--primary)]/25 bg-[var(--surface)]" : "border-[var(--border)] bg-[var(--background)]",
      )}
    >
      <legend className="sr-only">{attribute.name}</legend>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-bold text-[var(--text)]">{attribute.name}</span>
          {attribute.isSystem ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--gold-light)]/50 px-1.5 py-0.5 text-[10px] font-bold text-[var(--gold-dark)]">
              <Lock className="size-2.5" aria-hidden />
              ثابت
            </span>
          ) : null}
          <span
            className={cn(
              "rounded-full px-1.5 py-0.5 text-[10px] font-medium",
              attribute.isSelectable
                ? "bg-[var(--success-light)] text-[var(--success)]"
                : "bg-[var(--surface-secondary)] text-[var(--text-muted)]",
            )}
            title={attribute.isSelectable ? "مشتری هنگام خرید یکی را انتخاب می‌کند" : "فقط در مشخصات محصول"}
          >
            {attribute.isSelectable ? "انتخابی" : "مشخصات"}
          </span>
          <span className="text-[11px] text-[var(--text-muted)]">
            {chosen.length > 0 ? `${fa(chosen.length)} از ${fa(attribute.values.length)} انتخاب شده` : "انتخاب نشده"}
          </span>
        </div>
        {attribute.values.length > 1 ? (
          <button
            type="button"
            onClick={() => onSetAll(allSelected ? [] : attribute.values.map((v) => v.id))}
            className="text-[11px] font-medium text-[var(--primary)] hover:underline"
          >
            {allSelected ? "حذف همه" : "انتخاب همه"}
          </button>
        ) : null}
      </div>

      {attribute.values.length > 12 ? (
        <div className="relative mb-3">
          <Search className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-[var(--text-muted)]" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`جستجو در ${attribute.name}...`}
            aria-label={`جستجو در ${attribute.name}`}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] py-1.5 pr-8 pl-3 text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] focus:outline-none"
          />
        </div>
      ) : null}

      <div className="flex max-h-56 flex-wrap gap-2 overflow-y-auto p-0.5">
        {shown.map((value) => {
          const active = selectedSet.has(value.id);
          return attribute.isColor ? (
            <button
              key={value.id}
              type="button"
              aria-pressed={active}
              onClick={() => onToggle(value.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border py-1 ps-1 pe-3 text-xs font-medium transition-colors",
                active
                  ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--primary)]",
              )}
            >
              <span
                className="grid size-5 place-items-center rounded-full ring-1 ring-black/10"
                style={{ backgroundColor: value.hex ?? undefined }}
              >
                {active ? (
                  <Check className={cn("size-3", isLightColor(value.hex) ? "text-neutral-800" : "text-white")} aria-hidden />
                ) : null}
              </span>
              {value.name}
            </button>
          ) : (
            <button
              key={value.id}
              type="button"
              aria-pressed={active}
              onClick={() => onToggle(value.id)}
              className={cn(
                "min-w-11 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                active
                  ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--primary)]",
              )}
            >
              {value.name}
            </button>
          );
        })}
        {shown.length === 0 && q ? (
          <p className="text-xs text-[var(--text-muted)]">مقداری با «{q}» پیدا نشد.</p>
        ) : null}
        {!adding ? (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-dashed border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)]"
          >
            <Plus className="size-3.5" aria-hidden />
            مقدار جدید
          </button>
        ) : null}
      </div>

      {adding ? (
        <InlineAddValue
          attribute={attribute}
          onCancel={() => setAdding(false)}
          onAdded={(created) => {
            onAdded(created);
            setAdding(false);
          }}
        />
      ) : null}

      {attribute.isSelectable && chosen.length > 0 ? (
        <div className="mt-3 border-t border-dashed border-[var(--border)] pt-3">
          <p className="mb-2 text-[11px] text-[var(--text-muted)]">
            موجودی مقادیر انتخاب‌شده — روی هر مورد بزنید تا موجود / ناموجود شود:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {chosen.map((value) => {
              const off = unavailableSet.has(value.id);
              return (
                <button
                  key={value.id}
                  type="button"
                  aria-pressed={!off}
                  aria-label={`${value.name}: ${off ? "ناموجود" : "موجود"}`}
                  onClick={() => onToggleAvailability(value.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                    off
                      ? "border-[var(--destructive)]/30 bg-[var(--destructive-light)] text-[var(--destructive)]"
                      : "border-[var(--success)]/30 bg-[var(--success-light)] text-[var(--success)]",
                  )}
                >
                  {value.hex ? (
                    <span className="size-2.5 rounded-full ring-1 ring-black/10" style={{ backgroundColor: value.hex }} aria-hidden />
                  ) : null}
                  <span className={cn(off && "line-through")}>{value.name}</span>
                  {off ? <X className="size-3" aria-hidden /> : <Check className="size-3" aria-hidden />}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </fieldset>
  );
}

function InlineAddValue({
  attribute,
  onCancel,
  onAdded,
}: {
  attribute: AdminAttribute;
  onCancel: () => void;
  onAdded: (created: AdminAttributeValue[]) => void;
}) {
  const [name, setName] = useState("");
  const [hex, setHex] = useState("#A06F39");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const names = attribute.isColor ? [name.replace(/\s+/g, " ").trim()].filter(Boolean) : splitValueNames(name);
    if (names.length === 0) {
      setError("عنوان مقدار را وارد کنید");
      return;
    }
    const body: Record<string, unknown> = attribute.isColor
      ? { name: names[0], hex: normalizeHex(hex) }
      : names.length > 1
        ? { names }
        : { name: names[0] };
    if (attribute.isColor && !body.hex) {
      setError("کد رنگ معتبر نیست");
      return;
    }
    setSaving(true);
    const res = await attributeApi<{ created: AdminAttributeValue[] }>(
      `/api/admin/attributes/${attribute.id}/values`,
      "POST",
      body,
    );
    setSaving(false);
    if (!res.success || !res.data) {
      setError(res.message ?? "افزودن ناموفق بود");
      return;
    }
    toast.success(`${res.message ?? "اضافه شد"} و برای این محصول انتخاب شد`);
    onAdded(res.data.created);
  };

  return (
    <div className="mt-3 rounded-lg border border-[var(--primary)]/30 bg-[var(--surface)] p-2.5">
      <div className="flex items-center gap-2">
        {attribute.isColor ? (
          <label className="relative size-8 shrink-0 cursor-pointer overflow-hidden rounded-md ring-1 ring-black/10" title="انتخاب رنگ">
            <span className="absolute inset-0" style={{ backgroundColor: hex }} aria-hidden />
            <input
              type="color"
              value={hex}
              onChange={(e) => setHex(e.target.value.toUpperCase())}
              className="absolute inset-0 cursor-pointer opacity-0"
              aria-label="انتخاب رنگ"
            />
          </label>
        ) : null}
        <input
          autoFocus
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void submit();
            }
            if (e.key === "Escape") onCancel();
          }}
          placeholder={attribute.isColor ? "عنوان رنگ" : `مقدار جدید ${attribute.name} (چند مورد با کاما)`}
          aria-label={`مقدار جدید ${attribute.name}`}
          className="min-w-0 flex-1 rounded-md border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 text-xs text-[var(--text)] focus:border-[var(--primary)] focus:outline-none"
        />
        {attribute.isColor ? (
          <span dir="ltr" className="hidden font-mono text-[11px] text-[var(--text-muted)] sm:inline">
            {hex}
          </span>
        ) : null}
        <button
          type="button"
          onClick={() => void submit()}
          disabled={saving}
          className="inline-flex items-center gap-1 rounded-md bg-[var(--primary)] px-2.5 py-1.5 text-xs text-[var(--primary-foreground)] disabled:opacity-60"
        >
          {saving ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Plus className="size-3.5" aria-hidden />}
          افزودن
        </button>
        <button
          type="button"
          onClick={onCancel}
          aria-label="انصراف"
          className="grid size-7 place-items-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-secondary)]"
        >
          <X className="size-3.5" aria-hidden />
        </button>
      </div>
      {error ? <p role="alert" className="mt-1.5 text-[11px] text-[var(--destructive)]">{error}</p> : null}
    </div>
  );
}
