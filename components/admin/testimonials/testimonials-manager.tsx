"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  EyeOff,
  GripVertical,
  Loader2,
  MessageSquareQuote,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { TestimonialAvatar, TestimonialStars } from "@/components/sections/testimonial-card";
import { TestimonialDialog } from "@/components/admin/testimonials/testimonial-dialog";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AdminTestimonial } from "@/lib/testimonials";

type Status = "" | "active" | "inactive";
type Meta = { total: number; active: number; inactive: number; averageRating: number };

const fa = (n: number) => formatNumber(n);

function move<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item as T);
  return next;
}

/**
 * Admin «نظرات مشتریان»: the testimonials shown on the homepage under
 * «برندهای معتبر». Cards mirror the storefront look; order = display order.
 */
export function TestimonialsManager() {
  const [items, setItems] = useState<AdminTestimonial[] | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [status, setStatus] = useState<Status>("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [dialog, setDialog] = useState<{ item: AdminTestimonial | null } | null>(null);
  const [toDelete, setToDelete] = useState<AdminTestimonial | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  // Debounce search typing.
  useEffect(() => {
    const t = window.setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;
    const sp = new URLSearchParams();
    if (search) sp.set("search", search);
    if (status) sp.set("status", status);
    fetch(`/api/admin/testimonials?${sp.toString()}`)
      .then((r) => r.json())
      .then((json) => {
        if (cancelled) return;
        if (!json.success) {
          setError(true);
          return;
        }
        setError(false);
        setItems(json.data);
        setMeta(json.meta);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [search, status, reloadKey]);

  const reload = () => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  };

  const canReorder = !search && !status && (items?.length ?? 0) > 1;

  const saveOrder = async (next: AdminTestimonial[]) => {
    const previous = items;
    setItems(next);
    try {
      const res = await fetch("/api/admin/testimonials", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: next.map((t) => t.id) }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      toast.success("ترتیب نمایش ذخیره شد");
    } catch (e) {
      setItems(previous);
      toast.error(e instanceof Error && e.message ? e.message : "ذخیره ترتیب ناموفق بود");
    }
  };

  const moveBy = (id: string, delta: number) => {
    if (!items) return;
    const from = items.findIndex((t) => t.id === id);
    void saveOrder(move(items, from, from + delta));
  };

  const toggleActive = async (t: AdminTestimonial, isActive: boolean) => {
    setItems((prev) => prev?.map((x) => (x.id === t.id ? { ...x, isActive } : x)) ?? prev);
    setMeta((m) => (m ? { ...m, active: m.active + (isActive ? 1 : -1), inactive: m.inactive + (isActive ? -1 : 1) } : m));
    try {
      const res = await fetch(`/api/admin/testimonials/${t.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      toast.success(isActive ? `نظر «${t.name}» در سایت نمایش داده می‌شود` : `نظر «${t.name}» پنهان شد`);
    } catch {
      toast.error("تغییر وضعیت ناموفق بود");
      reload();
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/testimonials/${toDelete.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      toast.success("نظر مشتری حذف شد");
      setToDelete(null);
      reload();
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : "حذف ناموفق بود");
    } finally {
      setDeleting(false);
    }
  };

  const tabs = useMemo(
    () => [
      { value: "" as Status, label: "همه", count: meta?.total },
      { value: "active" as Status, label: "نمایش در سایت", count: meta?.active },
      { value: "inactive" as Status, label: "پنهان", count: meta?.inactive },
    ],
    [meta],
  );

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[var(--shadow-gold)]">
            <MessageSquareQuote className="size-6" aria-hidden />
          </span>
          <div>
            <h1 className="text-xl font-bold text-text sm:text-2xl">نظرات مشتریان</h1>
            <p className="mt-0.5 text-sm text-text-muted">در صفحه اصلی، زیر بخش «برندهای معتبر» نمایش داده می‌شوند</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/#testimonials"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden h-10 items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 text-sm text-text-secondary transition-colors hover:border-primary hover:text-primary sm:inline-flex"
          >
            <ExternalLink className="size-4" aria-hidden />
            مشاهده در سایت
          </a>
          <button
            type="button"
            onClick={reload}
            disabled={loading}
            aria-label="به‌روزرسانی"
            title="به‌روزرسانی"
            className="flex size-10 items-center justify-center rounded-xl border border-border bg-surface text-text-secondary transition-colors hover:border-primary hover:text-primary disabled:opacity-60"
          >
            <RefreshCw className={cn("size-4", loading && "animate-spin")} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => setDialog({ item: null })}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground shadow-[var(--shadow-soft)] transition-colors hover:bg-primary-hover sm:flex-none"
          >
            <Plus className="size-4" aria-hidden />
            نظر جدید
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="همه نظرات" value={meta ? fa(meta.total) : "…"} />
        <Kpi label="نمایش در سایت" value={meta ? fa(meta.active) : "…"} tone="success" />
        <Kpi label="پنهان" value={meta ? fa(meta.inactive) : "…"} tone="muted" />
        <Kpi
          label="میانگین امتیاز نظرات فعال"
          value={meta ? (meta.averageRating ? fa(meta.averageRating) : "—") : "…"}
          tone="gold"
          icon={<Star className="size-4 fill-gold text-gold" aria-hidden />}
        />
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="scrollbar-hide -mx-1 flex gap-1 overflow-x-auto px-1">
          {tabs.map((tab) => (
            <button
              key={tab.value || "all"}
              type="button"
              onClick={() => {
                setLoading(true);
                setStatus(tab.value);
              }}
              aria-pressed={status === tab.value}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors",
                status === tab.value
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-surface text-text-secondary hover:border-primary/40",
              )}
            >
              {tab.label}
              {tab.count !== undefined ? (
                <span className={cn("rounded-full px-1.5 text-[11px]", status === tab.value ? "bg-white/15" : "bg-surface-secondary")}>
                  {fa(tab.count)}
                </span>
              ) : null}
            </button>
          ))}
        </div>
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-text-muted" aria-hidden />
          <input
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setLoading(true);
            }}
            placeholder="جستجو در نام، توضیح یا متن نظر..."
            aria-label="جستجوی نظر"
            className="w-full rounded-xl border border-border bg-surface py-2.5 pr-9 pl-3 text-sm text-text placeholder:text-text-muted focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {/* List */}
      {error && !items ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-surface px-6 py-14 text-center">
          <AlertTriangle className="size-8 text-warning" aria-hidden />
          <p className="text-sm font-semibold text-text">دریافت نظرات ناموفق بود</p>
          <button type="button" onClick={reload} className="rounded-xl border border-border px-4 py-2 text-sm hover:border-primary hover:text-primary">
            تلاش دوباره
          </button>
        </div>
      ) : !items ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-hidden>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-56 animate-pulse rounded-2xl border border-border bg-surface" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-border bg-surface px-6 py-16 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-surface-secondary text-primary">
            <MessageSquareQuote className="size-6" aria-hidden />
          </span>
          <p className="text-sm font-semibold text-text">
            {search || status ? "نظری با این فیلترها پیدا نشد" : "هنوز نظری اضافه نشده است"}
          </p>
          {!search && !status ? (
            <>
              <p className="max-w-sm text-xs leading-6 text-text-muted">
                نظرات واقعی مشتریان را اضافه کنید تا در صفحه اصلی به شکل یک بخش جذاب و متحرک نمایش داده شوند.
              </p>
              <button
                type="button"
                onClick={() => setDialog({ item: null })}
                className="mt-1 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm text-primary-foreground"
              >
                <Plus className="size-4" aria-hidden />
                افزودن اولین نظر
              </button>
            </>
          ) : null}
        </div>
      ) : (
        <>
          <ul className={cn("grid gap-4 md:grid-cols-2 xl:grid-cols-3", loading && "opacity-60 transition-opacity")}>
            {items.map((t, index) => (
              <li
                key={t.id}
                draggable={canReorder}
                onDragStart={(e) => {
                  setDragId(t.id);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(e) => {
                  if (!dragId || dragId === t.id) return;
                  e.preventDefault();
                  if (overId !== t.id) setOverId(t.id);
                }}
                onDragLeave={() => setOverId((cur) => (cur === t.id ? null : cur))}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragId && dragId !== t.id) {
                    const from = items.findIndex((x) => x.id === dragId);
                    void saveOrder(move(items, from, index));
                  }
                  setDragId(null);
                  setOverId(null);
                }}
                onDragEnd={() => {
                  setDragId(null);
                  setOverId(null);
                }}
                className={cn(
                  "group relative flex flex-col rounded-2xl border bg-surface shadow-[var(--shadow-soft)] transition-all",
                  t.isActive ? "border-border" : "border-dashed border-border bg-surface-secondary/30",
                  dragId === t.id && "opacity-40",
                  overId === t.id && dragId !== t.id && "ring-2 ring-gold-dark",
                )}
              >
                <div className={cn("flex flex-1 flex-col p-5", !t.isActive && "opacity-60")}>
                  <div className="flex items-start justify-between gap-2">
                    <TestimonialStars rating={t.rating} />
                    <span className="flex items-center gap-1.5">
                      {!t.isActive ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-surface-secondary px-2 py-0.5 text-[10px] font-semibold text-text-muted">
                          <EyeOff className="size-3" aria-hidden />
                          پنهان
                        </span>
                      ) : null}
                      <span className="rounded-full bg-surface-secondary px-2 py-0.5 text-[10px] font-bold text-text-muted">
                        #{fa(index + 1)}
                      </span>
                    </span>
                  </div>
                  <p className="mt-3 line-clamp-4 flex-1 text-sm leading-7 text-text">{t.content}</p>
                  <div className="mt-4 flex items-center gap-3">
                    <TestimonialAvatar name={t.name} avatar={t.avatar} className="size-10" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-text">{t.name}</span>
                      {t.subtitle ? <span className="block truncate text-xs text-text-muted">{t.subtitle}</span> : null}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-2.5">
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-text-secondary">
                    <Switch
                      checked={t.isActive}
                      onCheckedChange={(v) => void toggleActive(t, v)}
                      aria-label={`نمایش نظر ${t.name} در سایت`}
                    />
                    {t.isActive ? "نمایش در سایت" : "پنهان"}
                  </label>
                  <div className="flex items-center gap-0.5">
                    {canReorder ? (
                      <>
                        <span className="hidden cursor-grab px-1 text-text-muted/50 group-hover:text-text-muted md:block" aria-hidden>
                          <GripVertical className="size-4" />
                        </span>
                        <RowButton label="انتقال به قبل" disabled={index === 0} onClick={() => moveBy(t.id, -1)}>
                          <ChevronRight className="size-4" />
                        </RowButton>
                        <RowButton label="انتقال به بعد" disabled={index === items.length - 1} onClick={() => moveBy(t.id, 1)}>
                          <ChevronLeft className="size-4" />
                        </RowButton>
                      </>
                    ) : null}
                    <RowButton label={`ویرایش نظر ${t.name}`} onClick={() => setDialog({ item: t })}>
                      <Pencil className="size-4" />
                    </RowButton>
                    <RowButton label={`حذف نظر ${t.name}`} danger onClick={() => setToDelete(t)}>
                      <Trash2 className="size-4" />
                    </RowButton>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {canReorder ? (
            <p className="flex items-center gap-1.5 text-xs text-text-muted">
              <GripVertical className="size-3.5" aria-hidden />
              ترتیب کارت‌ها همان ترتیب نمایش در سایت است؛ برای جابجایی بکشید و رها کنید یا از فلش‌ها استفاده کنید.
            </p>
          ) : null}
        </>
      )}

      {dialog ? (
        <TestimonialDialog
          key={dialog.item?.id ?? "new"}
          open
          item={dialog.item}
          onOpenChange={(open) => !open && setDialog(null)}
          onSaved={() => {
            setDialog(null);
            reload();
          }}
        />
      ) : null}

      <Dialog open={!!toDelete} onOpenChange={(open) => !open && !deleting && setToDelete(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="items-center text-center sm:text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-destructive-light text-destructive">
              <Trash2 className="size-5" aria-hidden />
            </span>
            <DialogTitle className="text-base font-bold">حذف نظر «{toDelete?.name}»؟</DialogTitle>
            <DialogDescription className="text-sm leading-7 text-text-secondary">
              این نظر برای همیشه حذف می‌شود. اگر فقط نمی‌خواهید نمایش داده شود، آن را «پنهان» کنید.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => setToDelete(null)}
              disabled={deleting}
              className="rounded-xl border border-border px-5 py-2 text-sm font-medium text-text-secondary hover:bg-surface-secondary"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={() => void confirmDelete()}
              disabled={deleting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-destructive px-5 py-2 text-sm font-medium text-white hover:bg-destructive/90 disabled:opacity-60"
            >
              {deleting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Trash2 className="size-4" aria-hidden />}
              بله، حذف شود
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Kpi({
  label,
  value,
  tone = "primary",
  icon,
}: {
  label: string;
  value: string;
  tone?: "primary" | "success" | "muted" | "gold";
  icon?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface px-4 py-3.5 shadow-[var(--shadow-soft)]">
      <p className="text-xs text-text-muted">{label}</p>
      <p
        className={cn(
          "mt-1 flex items-center gap-1.5 text-2xl font-black",
          tone === "success" ? "text-success" : tone === "muted" ? "text-text-secondary" : tone === "gold" ? "text-gold-dark" : "text-text",
        )}
      >
        {value}
        {icon}
      </p>
    </div>
  );
}

function RowButton({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "grid size-8 place-items-center rounded-lg text-text-muted transition-colors disabled:opacity-30",
        danger ? "hover:bg-destructive-light hover:text-destructive" : "hover:bg-surface-secondary hover:text-primary",
      )}
    >
      {children}
    </button>
  );
}
