"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertTriangle,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Link2,
  Loader2,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import {
  absoluteUrl,
  copyText,
  fileExtension,
  formatBytes,
  formatCount,
  formatMediaDate,
  isProcessing,
  savedPercent,
  type MediaFolder,
  type MediaItem,
  type MediaUsage,
} from "./media-helpers";
import { MediaThumb } from "./media-thumb";

const fieldClass =
  "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text outline-none transition-colors placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary/15";

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 text-xs">
      <dt className="text-text-muted">{label}</dt>
      <dd className="min-w-0 truncate text-end font-medium text-text">{children}</dd>
    </div>
  );
}

export function MediaDetailsPanel({
  item,
  folders,
  onClose,
  onUpdated,
  onDeleted,
  onOptimize,
}: {
  item: MediaItem | null;
  folders: MediaFolder[];
  onClose: () => void;
  onUpdated: (item: MediaItem) => void;
  onDeleted: (id: string) => void;
  onOptimize: (ids: string[]) => void;
}) {
  return (
    <Sheet open={!!item} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="left" className="w-full gap-0 overflow-y-auto p-0 sm:max-w-md">
        {item ? (
          <PanelBody
            key={item.id}
            item={item}
            folders={folders}
            onUpdated={onUpdated}
            onDeleted={(id) => {
              onDeleted(id);
              onClose();
            }}
            onOptimize={onOptimize}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function PanelBody({
  item,
  folders,
  onUpdated,
  onDeleted,
  onOptimize,
}: {
  item: MediaItem;
  folders: MediaFolder[];
  onUpdated: (item: MediaItem) => void;
  onDeleted: (id: string) => void;
  onOptimize: (ids: string[]) => void;
}) {
  const [name, setName] = useState(item.originalName);
  const [alt, setAlt] = useState(item.alt ?? "");
  const [folderId, setFolderId] = useState(item.folderId ?? "");
  const [saving, setSaving] = useState(false);
  const [usage, setUsage] = useState<MediaUsage | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/media/${item.id}`)
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled && json.success) setUsage(json.data.usage as MediaUsage);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [item.id]);

  const dirty = name.trim() !== item.originalName || alt.trim() !== (item.alt ?? "") || folderId !== (item.folderId ?? "");
  const saved = savedPercent(item);
  const processing = isProcessing(item);
  const canOptimize = item.type === "image" && item.mimeType !== "image/svg+xml" && !processing && (item.status === "failed" || !item.processedAt);

  const save = async () => {
    if (!name.trim()) {
      toast.error("نام فایل الزامی است");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/media/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ originalName: name.trim(), alt: alt.trim() || null, folderId: folderId || null }),
      });
      const json = await res.json();
      if (json.success) {
        onUpdated(json.data as MediaItem);
        toast.success("تغییرات ذخیره شد");
      } else toast.error(json.message || "خطا در ذخیره");
    } catch {
      toast.error("خطای شبکه");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/media/${item.id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.success) {
        toast.success("فایل حذف شد");
        onDeleted(item.id);
      } else toast.error(json.message || "خطا در حذف");
    } catch {
      toast.error("خطای شبکه");
    } finally {
      setDeleting(false);
    }
  };

  const copyUrl = async () => {
    if (await copyText(absoluteUrl(item.url))) toast.success("لینک فایل کپی شد");
    else toast.error("کپی انجام نشد");
  };

  return (
    <>
      <SheetHeader className="border-b border-border px-5 py-4 text-start">
        <SheetTitle className="truncate pe-8 text-base">{item.originalName}</SheetTitle>
        <SheetDescription className="text-xs">
          {fileExtension(item)} · {formatBytes(item.size)}
          {item.width ? ` · ${formatCount(item.width)}×${formatCount(item.height ?? 0)}` : ""}
        </SheetDescription>
      </SheetHeader>

      <div className="bg-[repeating-conic-gradient(var(--surface-secondary)_0%_25%,var(--surface)_0%_50%)] bg-[length:16px_16px] p-4">
        <div className="relative mx-auto aspect-square max-h-80 overflow-hidden rounded-xl">
          {item.type === "video" ? (
            <video src={item.url} controls className="h-full w-full rounded-xl bg-black object-contain" />
          ) : (
            <MediaThumb item={item} fit="contain" className="bg-transparent" />
          )}
        </div>
      </div>

      <div className="space-y-5 p-5">
        {/* Optimization status */}
        {processing ? (
          <div className="flex items-start gap-3 rounded-xl border border-info/25 bg-info-light p-3 text-xs text-info">
            <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin" aria-hidden />
            <p className="leading-5">این تصویر در صف بهینه‌سازی است و به‌زودی به WebP فشرده تبدیل می‌شود. تا آن زمان نسخه اصلی نمایش داده می‌شود.</p>
          </div>
        ) : item.status === "failed" ? (
          <div className="flex items-start gap-3 rounded-xl border border-destructive/25 bg-destructive-light p-3 text-xs text-destructive">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <div className="leading-5">
              <p className="font-semibold">بهینه‌سازی ناموفق بود؛ فایل اصلی استفاده می‌شود.</p>
              {item.processingError ? <p className="mt-0.5 opacity-80" dir="ltr">{item.processingError}</p> : null}
            </div>
          </div>
        ) : saved !== null ? (
          <div className="flex items-center gap-3 rounded-xl border border-success/25 bg-success-light p-3 text-xs text-success">
            <Sparkles className="size-4 shrink-0" aria-hidden />
            <p className="flex-1 leading-5">
              بهینه‌شده به WebP — از {formatBytes(item.originalSize)} به {formatBytes(item.size)}
            </p>
            <span className="rounded-full bg-success px-2 py-0.5 font-bold text-white">{formatCount(saved)}٪−</span>
          </div>
        ) : null}

        {/* Quick actions */}
        <div className="grid grid-cols-4 gap-2">
          {[
            { label: "کپی لینک", icon: Link2, onClick: copyUrl },
            { label: "باز کردن", icon: ExternalLink, href: item.url },
            { label: "دانلود", icon: Download, href: item.url, download: true },
            { label: "کپی مسیر", icon: Copy, onClick: async () => { if (await copyText(item.url)) toast.success("مسیر کپی شد"); } },
          ].map((a) =>
            a.href ? (
              <a
                key={a.label}
                href={a.href}
                target="_blank"
                rel="noopener noreferrer"
                download={a.download ? `${item.originalName}.${fileExtension(item).toLowerCase()}` : undefined}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-border px-1 py-2.5 text-[11px] text-text-secondary transition-colors hover:border-primary hover:text-primary"
              >
                <a.icon className="size-4" aria-hidden />
                {a.label}
              </a>
            ) : (
              <button
                key={a.label}
                type="button"
                onClick={a.onClick}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-border px-1 py-2.5 text-[11px] text-text-secondary transition-colors hover:border-primary hover:text-primary"
              >
                <a.icon className="size-4" aria-hidden />
                {a.label}
              </button>
            )
          )}
        </div>

        {/* Edit form */}
        <div className="space-y-3">
          <div>
            <label htmlFor="md-name" className="mb-1.5 block text-xs font-medium text-text">نام فایل</label>
            <input id="md-name" value={name} onChange={(e) => setName(e.target.value)} className={fieldClass} />
          </div>
          <div>
            <label htmlFor="md-alt" className="mb-1.5 block text-xs font-medium text-text">
              متن جایگزین (Alt) <span className="font-normal text-text-muted">— برای سئو و دسترس‌پذیری</span>
            </label>
            <textarea id="md-alt" value={alt} onChange={(e) => setAlt(e.target.value)} rows={2} className={cn(fieldClass, "resize-none")} placeholder="توضیح کوتاه درباره محتوای تصویر" />
          </div>
          <div>
            <label htmlFor="md-folder" className="mb-1.5 block text-xs font-medium text-text">پوشه</label>
            <select id="md-folder" value={folderId} onChange={(e) => setFolderId(e.target.value)} className={fieldClass}>
              <option value="">بدون پوشه</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={save}
            disabled={!dirty || saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            ذخیره تغییرات
          </button>
        </div>

        {/* Info */}
        <dl className="divide-y divide-border rounded-xl border border-border px-3">
          <InfoRow label="نوع">{item.mimeType ?? item.type}</InfoRow>
          <InfoRow label="حجم فعلی">{formatBytes(item.size)}</InfoRow>
          {item.originalSize && item.originalSize !== item.size ? (
            <InfoRow label="حجم اصلی">{formatBytes(item.originalSize)}</InfoRow>
          ) : null}
          {item.width ? <InfoRow label="ابعاد">{`${formatCount(item.width)} × ${formatCount(item.height ?? 0)} پیکسل`}</InfoRow> : null}
          <InfoRow label="تاریخ آپلود">{formatMediaDate(item.createdAt)}</InfoRow>
          <InfoRow label="آدرس">
            <span dir="ltr" className="font-mono text-[11px]">{item.url}</span>
          </InfoRow>
        </dl>

        {/* Usage */}
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-text">
            <ImageIcon className="size-3.5 text-text-muted" aria-hidden />
            محل استفاده
          </p>
          {!usage ? (
            <div className="h-10 animate-pulse rounded-lg bg-surface-secondary" />
          ) : usage.total === 0 ? (
            <p className="rounded-lg bg-surface-secondary px-3 py-2 text-xs text-text-muted">این فایل جایی استفاده نشده است.</p>
          ) : (
            <ul className="flex flex-wrap gap-1.5">
              {usage.products.map((p) => (
                <li key={`p${p.id}`}>
                  <Link
                    href={`/admin/products/${p.id}/edit` as Route}
                    className="inline-flex max-w-56 items-center gap-1 truncate rounded-full border border-border px-2.5 py-1 text-[11px] text-text-secondary hover:border-primary hover:text-primary"
                  >
                    محصول: {p.name}
                  </Link>
                </li>
              ))}
              {usage.categories.map((c) => (
                <li key={`c${c.id}`} className="rounded-full border border-border px-2.5 py-1 text-[11px] text-text-secondary">دسته: {c.name}</li>
              ))}
              {usage.brands.map((b) => (
                <li key={`b${b.id}`} className="rounded-full border border-border px-2.5 py-1 text-[11px] text-text-secondary">برند: {b.name}</li>
              ))}
              {usage.banners.map((b) => (
                <li key={`n${b.id}`} className="rounded-full border border-border px-2.5 py-1 text-[11px] text-text-secondary">بنر: {b.title}</li>
              ))}
            </ul>
          )}
        </div>

        {/* Danger zone */}
        <div className="flex flex-wrap gap-2 border-t border-border pt-4">
          {canOptimize ? (
            <button
              type="button"
              onClick={() => onOptimize([item.id])}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-gold-dark/40 bg-gold-light/30 px-3 py-2 text-xs font-medium text-primary hover:bg-gold-light/50"
            >
              <Sparkles className="size-4" />
              {item.status === "failed" ? "تلاش مجدد بهینه‌سازی" : "بهینه‌سازی و تبدیل به WebP"}
            </button>
          ) : null}
          {confirmDelete ? (
            <div className="w-full rounded-xl border border-destructive/30 bg-destructive-light p-3">
              <p className="text-xs leading-5 text-destructive">
                {usage && usage.total > 0
                  ? `این فایل در ${formatCount(usage.total)} مورد استفاده شده و با حذف آن، تصویرشان نمایش داده نمی‌شود. مطمئن هستید؟`
                  : "این فایل برای همیشه حذف می‌شود. مطمئن هستید؟"}
              </p>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={remove} disabled={deleting} className="inline-flex items-center gap-1.5 rounded-lg bg-destructive px-3 py-1.5 text-xs font-medium text-white disabled:opacity-60">
                  {deleting ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
                  بله، حذف شود
                </button>
                <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-text-secondary">
                  انصراف
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-destructive/30 px-3 py-2 text-xs font-medium text-destructive hover:bg-destructive-light"
            >
              <Trash2 className="size-4" />
              حذف فایل
            </button>
          )}
        </div>
      </div>
    </>
  );
}
