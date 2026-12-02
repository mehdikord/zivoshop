"use client";

import { useState } from "react";
import { Filter, Loader2, Lock, MousePointerClick, Sparkles } from "lucide-react";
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
import {
  attributeApi,
  splitValueNames,
  type AdminAttribute,
} from "@/components/admin/attributes/attribute-api";

const SUGGESTIONS = ["جنس پارچه", "طرح", "نوع فنر", "کاپ", "قد", "کشور سازنده"];

/**
 * Create / edit an attribute. On create, initial values can be typed in one
 * go (comma or one per line) so a new attribute is usable immediately.
 */
export function AttributeDialog({
  open,
  attribute,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  /** Edit mode when set. */
  attribute: AdminAttribute | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (id: string) => void;
}) {
  const isEdit = attribute !== null;
  const [name, setName] = useState(attribute?.name ?? "");
  const [isSelectable, setIsSelectable] = useState(attribute?.isSelectable ?? true);
  const [isFilterable, setIsFilterable] = useState(attribute?.isFilterable ?? true);
  const [initialValues, setInitialValues] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const parsedValues = splitValueNames(initialValues);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.replace(/\s+/g, " ").trim();
    if (!trimmed) {
      setError("نام ویژگی را وارد کنید");
      return;
    }
    setSaving(true);
    setError(null);

    const res = await attributeApi<{ id: string }>(
      isEdit ? `/api/admin/attributes/${attribute.id}` : "/api/admin/attributes",
      isEdit ? "PATCH" : "POST",
      { name: trimmed, isSelectable, isFilterable },
    );
    if (!res.success || !res.data) {
      setSaving(false);
      if (res.field === "name") setError(res.message ?? "نام نامعتبر است");
      else toast.error(res.message ?? "خطا در ذخیره ویژگی");
      return;
    }

    const id = res.data.id;
    if (!isEdit && parsedValues.length > 0) {
      const values = await attributeApi(`/api/admin/attributes/${id}/values`, "POST", { names: parsedValues });
      if (!values.success) toast.error(values.message ?? "ویژگی ساخته شد ولی افزودن مقادیر ناموفق بود");
    }

    setSaving(false);
    toast.success(
      isEdit
        ? "ویژگی به‌روزرسانی شد"
        : parsedValues.length > 0
          ? `ویژگی «${trimmed}» با ${formatNumber(parsedValues.length)} مقدار ساخته شد`
          : `ویژگی «${trimmed}» ساخته شد`,
    );
    onSaved(id);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !saving && onOpenChange(v)}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-0 sm:max-w-lg">
        <form onSubmit={submit}>
          <DialogHeader className="border-b border-border px-6 pt-6 pb-4 text-start sm:text-start">
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <span className="grid size-8 place-items-center rounded-xl bg-primary text-primary-foreground">
                <Sparkles className="size-4" aria-hidden />
              </span>
              {isEdit ? `ویرایش ویژگی «${attribute.name}»` : "ویژگی جدید"}
            </DialogTitle>
            <DialogDescription className="text-xs leading-6 text-text-muted">
              {isEdit
                ? "نام و نحوه استفاده از این ویژگی را تغییر دهید."
                : "مثلاً «جنس پارچه» یا «طرح». بعد از ساخت، مقادیرش را اضافه و در فرم محصول به محصولات متصل کنید."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 px-6 py-5">
            <div>
              <label htmlFor="attr-name" className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-text">
                نام ویژگی <span className="text-destructive">*</span>
                {attribute?.isSystem ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-gold-light/50 px-2 py-0.5 text-[10px] font-bold text-gold-dark">
                    <Lock className="size-3" aria-hidden />
                    ویژگی ثابت
                  </span>
                ) : null}
              </label>
              <input
                id="attr-name"
                autoFocus
                value={name}
                maxLength={100}
                onChange={(e) => {
                  setName(e.target.value);
                  setError(null);
                }}
                aria-invalid={!!error}
                aria-describedby={error ? "attr-name-error" : undefined}
                placeholder="مثلاً جنس پارچه"
                className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-text placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none aria-[invalid=true]:border-destructive"
              />
              {error ? (
                <p id="attr-name-error" role="alert" className="mt-1.5 text-xs text-destructive">
                  {error}
                </p>
              ) : null}
              {!isEdit ? (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-text-muted">پیشنهاد:</span>
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setName(s);
                        setError(null);
                      }}
                      className="rounded-full border border-border px-2.5 py-0.5 text-[11px] text-text-secondary transition-colors hover:border-primary hover:text-primary"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="space-y-2.5">
              <FlagRow
                icon={MousePointerClick}
                title="انتخاب توسط مشتری"
                hint={
                  isSelectable
                    ? "مشتری قبل از افزودن به سبد، یکی از مقادیر را انتخاب می‌کند (مثل سایز)."
                    : "فقط در مشخصات محصول نمایش داده می‌شود (مثل جنس پارچه)."
                }
                checked={isSelectable}
                onChange={setIsSelectable}
              />
              <FlagRow
                icon={Filter}
                title="نمایش در فیلترهای فروشگاه"
                hint="مشتری می‌تواند محصولات را بر اساس این ویژگی فیلتر کند."
                checked={isFilterable}
                onChange={setIsFilterable}
              />
            </div>

            {!isEdit ? (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="attr-values" className="text-sm font-medium text-text">
                    مقادیر اولیه <span className="text-xs font-normal text-text-muted">(اختیاری)</span>
                  </label>
                  {parsedValues.length > 0 ? (
                    <span className="text-[11px] text-text-muted">{formatNumber(parsedValues.length)} مقدار</span>
                  ) : null}
                </div>
                <textarea
                  id="attr-values"
                  value={initialValues}
                  onChange={(e) => setInitialValues(e.target.value)}
                  rows={3}
                  placeholder={"نخی، ساتن، توری\nیا هر مقدار در یک خط"}
                  className="w-full resize-none rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm leading-7 text-text placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none"
                />
                {parsedValues.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {parsedValues.slice(0, 20).map((v) => (
                      <span key={v} className="rounded-lg bg-surface-secondary px-2 py-0.5 text-[11px] font-medium text-text-secondary">
                        {v}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border bg-surface-secondary/30 px-6 py-4">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={saving}
              className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-text-secondary transition-colors hover:bg-surface-secondary"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2 text-sm font-medium text-primary-foreground shadow-[var(--shadow-soft)] transition-colors hover:bg-primary-hover disabled:opacity-60"
            >
              {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              {isEdit ? "ذخیره تغییرات" : "ساخت ویژگی"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function FlagRow({
  icon: Icon,
  title,
  hint,
  checked,
  onChange,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  hint: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 transition-colors",
        checked ? "border-primary/30 bg-surface-secondary/50" : "border-border hover:border-primary/30",
      )}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", checked ? "text-primary" : "text-text-muted")} />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-text">{title}</span>
        <span className="mt-0.5 block text-[11px] leading-5 text-text-muted">{hint}</span>
      </span>
      <Switch checked={checked} onCheckedChange={onChange} className="mt-0.5" aria-label={title} />
    </label>
  );
}
