"use client";

import { useState } from "react";
import { Eye, ImagePlus, Loader2, MessageSquareQuote, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { MediaPickerDialog } from "@/components/admin/media/media-picker-dialog";
import { TestimonialAvatar, TestimonialCard } from "@/components/sections/testimonial-card";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AdminTestimonial } from "@/lib/testimonials";

const CONTENT_MAX = 1000;
const RATING_LABELS = ["", "ضعیف", "متوسط", "خوب", "خیلی خوب", "عالی"];

type Errors = Partial<Record<"name" | "subtitle" | "content" | "rating" | "avatar", string>>;

/** Create / edit a homepage testimonial, with a live preview of the card. */
export function TestimonialDialog({
  open,
  item,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  item: AdminTestimonial | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (saved: AdminTestimonial) => void;
}) {
  const isEdit = item !== null;
  const [name, setName] = useState(item?.name ?? "");
  const [subtitle, setSubtitle] = useState(item?.subtitle ?? "");
  const [content, setContent] = useState(item?.content ?? "");
  const [rating, setRating] = useState(item?.rating ?? 5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [avatar, setAvatar] = useState<string | null>(item?.avatar ?? null);
  const [isActive, setIsActive] = useState(item?.isActive ?? true);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  const clear = (key: keyof Errors) => setErrors((prev) => ({ ...prev, [key]: undefined }));
  const shownRating = hoverRating ?? rating;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Errors = {};
    if (!name.trim()) next.name = "نام مشتری را وارد کنید";
    if (content.trim().length < 5) next.content = "متن نظر را وارد کنید (حداقل ۵ کاراکتر)";
    if (content.length > CONTENT_MAX) next.content = "متن نظر حداکثر ۱۰۰۰ کاراکتر است";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    try {
      const res = await fetch(isEdit ? `/api/admin/testimonials/${item.id}` : "/api/admin/testimonials", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          subtitle: subtitle.trim(),
          content: content.trim(),
          rating,
          avatar: avatar ?? "",
          isActive,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        if (json.field) setErrors({ [json.field]: json.message });
        else toast.error(json.message ?? "ذخیره ناموفق بود");
        return;
      }
      toast.success(json.message ?? "ذخیره شد");
      onSaved(json.data as AdminTestimonial);
    } catch {
      toast.error("خطای ارتباط با سرور");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-text placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none aria-[invalid=true]:border-destructive";

  return (
    <>
      <Dialog open={open} onOpenChange={(v) => !saving && onOpenChange(v)}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-0 sm:max-w-4xl">
          <form onSubmit={submit} noValidate>
            <DialogHeader className="border-b border-border px-6 pt-6 pb-4 text-start sm:text-start">
              <DialogTitle className="flex items-center gap-2 text-base font-bold">
                <span className="grid size-8 place-items-center rounded-xl bg-primary text-primary-foreground">
                  <MessageSquareQuote className="size-4" aria-hidden />
                </span>
                {isEdit ? "ویرایش نظر مشتری" : "نظر مشتری جدید"}
              </DialogTitle>
              <DialogDescription className="text-xs leading-6 text-text-muted">
                این نظر در صفحه اصلی، در بخش «نظرات مشتریان» (زیر برندهای معتبر) نمایش داده می‌شود.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-6 px-6 py-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
              {/* -------- Form -------- */}
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="tm-name" className="mb-1.5 block text-sm font-medium text-text">
                      نام مشتری <span className="text-destructive">*</span>
                    </label>
                    <input
                      id="tm-name"
                      autoFocus
                      value={name}
                      maxLength={255}
                      onChange={(e) => {
                        setName(e.target.value);
                        clear("name");
                      }}
                      aria-invalid={!!errors.name}
                      placeholder="مثلاً سارا محمدی"
                      className={inputClass}
                    />
                    {errors.name ? <FieldError>{errors.name}</FieldError> : null}
                  </div>
                  <div>
                    <label htmlFor="tm-subtitle" className="mb-1.5 block text-sm font-medium text-text">
                      توضیح کوتاه
                    </label>
                    <input
                      id="tm-subtitle"
                      value={subtitle}
                      maxLength={255}
                      onChange={(e) => {
                        setSubtitle(e.target.value);
                        clear("subtitle");
                      }}
                      aria-invalid={!!errors.subtitle}
                      placeholder="مثلاً خریدار ست توری · تهران"
                      className={inputClass}
                    />
                    {errors.subtitle ? <FieldError>{errors.subtitle}</FieldError> : null}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="tm-content" className="text-sm font-medium text-text">
                      متن نظر <span className="text-destructive">*</span>
                    </label>
                    <span className={cn("text-[11px]", content.length > CONTENT_MAX ? "text-destructive" : "text-text-muted")}>
                      {formatNumber(content.length)} / {formatNumber(CONTENT_MAX)}
                    </span>
                  </div>
                  <textarea
                    id="tm-content"
                    value={content}
                    rows={5}
                    onChange={(e) => {
                      setContent(e.target.value);
                      clear("content");
                    }}
                    aria-invalid={!!errors.content}
                    placeholder="تجربه مشتری از خرید، کیفیت محصول، ارسال و ..."
                    className={cn(inputClass, "resize-y leading-7")}
                  />
                  {errors.content ? (
                    <FieldError>{errors.content}</FieldError>
                  ) : (
                    <p className="mt-1 text-[11px] text-text-muted">متن‌های کوتاه‌تر (حدود ۱۵۰ تا ۲۵۰ کاراکتر) در کارت خواناتر هستند.</p>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <span id="tm-rating-label" className="mb-1.5 block text-sm font-medium text-text">
                      امتیاز
                    </span>
                    <div
                      role="radiogroup"
                      aria-labelledby="tm-rating-label"
                      className="flex items-center gap-1 rounded-xl border border-border bg-surface px-3 py-2"
                      onMouseLeave={() => setHoverRating(null)}
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          role="radio"
                          aria-checked={rating === n}
                          aria-label={`${formatNumber(n)} ستاره`}
                          onMouseEnter={() => setHoverRating(n)}
                          onClick={() => setRating(n)}
                          className="rounded-md p-0.5 transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-gold-dark focus-visible:outline-none"
                        >
                          <Star className={cn("size-6", n <= shownRating ? "fill-gold text-gold" : "fill-border text-border")} aria-hidden />
                        </button>
                      ))}
                      <span className="ms-auto text-xs font-semibold text-text-secondary">{RATING_LABELS[shownRating]}</span>
                    </div>
                  </div>

                  <div>
                    <span className="mb-1.5 block text-sm font-medium text-text">تصویر مشتری</span>
                    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2">
                      <TestimonialAvatar name={name || "؟"} avatar={avatar} className="size-10" />
                      <div className="flex flex-1 flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPickerOpen(true)}
                          className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-text-secondary hover:border-primary hover:text-primary"
                        >
                          <ImagePlus className="size-3.5" aria-hidden />
                          {avatar ? "تغییر" : "انتخاب تصویر"}
                        </button>
                        {avatar ? (
                          <button
                            type="button"
                            onClick={() => setAvatar(null)}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-text-muted hover:bg-destructive-light hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                            حذف
                          </button>
                        ) : (
                          <span className="text-[11px] text-text-muted">اختیاری؛ بدون تصویر، حرف اول نام نمایش داده می‌شود.</span>
                        )}
                      </div>
                    </div>
                    {errors.avatar ? <FieldError>{errors.avatar}</FieldError> : null}
                  </div>
                </div>

                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-3 transition-colors hover:border-primary/30">
                  <span>
                    <span className="block text-sm font-medium text-text">نمایش در سایت</span>
                    <span className="block text-[11px] text-text-muted">
                      {isActive ? "این نظر در صفحه اصلی نمایش داده می‌شود." : "پنهان است و فقط در پنل مدیریت دیده می‌شود."}
                    </span>
                  </span>
                  <Switch checked={isActive} onCheckedChange={setIsActive} aria-label="نمایش در سایت" />
                </label>
              </div>

              {/* -------- Live preview -------- */}
              <div className="lg:border-s lg:border-border lg:ps-6">
                <p className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-text-muted">
                  <Eye className="size-3.5" aria-hidden />
                  پیش‌نمایش در صفحه اصلی
                </p>
                <div className="rounded-2xl bg-gradient-to-b from-surface-secondary/70 to-background p-4">
                  <TestimonialCard
                    testimonial={{
                      name: name.trim() || "نام مشتری",
                      subtitle: subtitle.trim() || null,
                      content: content.trim() || "متن نظر مشتری اینجا نمایش داده می‌شود…",
                      rating,
                      avatar,
                    }}
                    className={cn(!isActive && "opacity-60")}
                  />
                </div>
              </div>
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
                {isEdit ? "ذخیره تغییرات" : "افزودن نظر"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <MediaPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        accept="image"
        title="انتخاب تصویر مشتری"
        onSelect={(items) => {
          const picked = items[0];
          if (picked) {
            setAvatar(picked.url);
            clear("avatar");
          }
        }}
      />
    </>
  );
}

function FieldError({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="mt-1.5 text-xs text-destructive">
      {children}
    </p>
  );
}
