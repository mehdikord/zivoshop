"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Film, HardDrive, Images, Loader2, Sparkles, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { MediaLibrary } from "@/components/admin/media/media-library";
import { formatBytes, formatCount, type MediaStats } from "@/components/admin/media/media-helpers";

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = "default",
  children,
  spin,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: "default" | "success" | "info" | "warning";
  children?: React.ReactNode;
  spin?: boolean;
}) {
  const tones = {
    default: "bg-surface-secondary text-primary",
    success: "bg-success-light text-success",
    info: "bg-info-light text-info",
    warning: "bg-warning-light text-warning",
  } as const;
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-surface p-4 shadow-soft">
      <div className="flex items-start gap-3">
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", tones[tone])}>
          <Icon className={cn("size-5", spin && "animate-spin motion-reduce:animate-none")} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-text-muted">{label}</p>
          <p className="mt-0.5 truncate text-xl font-bold text-text tabular-nums">{value}</p>
          {hint ? <p className="mt-0.5 truncate text-[11px] text-text-secondary">{hint}</p> : null}
        </div>
      </div>
      {children}
    </div>
  );
}

export default function MediaPage() {
  const [stats, setStats] = useState<MediaStats | null>(null);
  const [optimizingAll, setOptimizingAll] = useState(false);
  const [libraryKey, setLibraryKey] = useState(0);

  const loadStats = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/media/stats", { cache: "no-store" });
      const json = await res.json();
      if (json.success) setStats(json.data);
    } catch {
      // stats are informational only
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    loadStats();
  }, [loadStats]);

  // Keep the queue counter live while the server is optimizing.
  useEffect(() => {
    if (!stats || stats.pending === 0) return;
    const t = setInterval(loadStats, 4000);
    return () => clearInterval(t);
  }, [stats, loadStats]);

  const optimizeAll = async () => {
    setOptimizingAll(true);
    try {
      const res = await fetch("/api/admin/media/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "optimize", scope: "all-unoptimized" }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(`${formatCount(json.data.count)} تصویر به صف بهینه‌سازی اضافه شد`, {
          description: "این کار در پس‌زمینه انجام می‌شود؛ می‌توانید صفحه را ترک کنید.",
        });
        loadStats();
        setLibraryKey((k) => k + 1);
      } else toast.error(json.message || "خطا");
    } catch {
      toast.error("خطای شبکه");
    } finally {
      setOptimizingAll(false);
    }
  };

  const optimizable = (stats?.unoptimized ?? 0) + (stats?.failed ?? 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-gold">
            <Images className="size-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-text">کتابخانه رسانه</h1>
            <p className="text-sm text-text-muted">
              تصاویر به‌صورت خودکار و بدون افت محسوس کیفیت فشرده و به WebP تبدیل می‌شوند.
            </p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          icon={Images}
          label="کل فایل‌ها"
          value={stats ? formatCount(stats.total) : "…"}
          hint={
            stats ? (
              <span className="inline-flex items-center gap-2">
                <span>{formatCount(stats.images)} تصویر</span>
                <span className="inline-flex items-center gap-0.5"><Film className="size-3" />{formatCount(stats.videos)} ویدئو</span>
              </span>
            ) : null
          }
        />
        <StatCard icon={HardDrive} label="فضای اشغال‌شده" value={stats ? formatBytes(stats.totalSize) : "…"} hint="مجموع حجم فایل‌ها روی سرور" />
        <StatCard
          icon={Sparkles}
          tone="success"
          label="صرفه‌جویی با بهینه‌سازی"
          value={stats ? formatBytes(stats.savedBytes) : "…"}
          hint={stats && stats.optimizedCount > 0 ? `${formatCount(stats.savedPercent)}٪ کاهش حجم در ${formatCount(stats.optimizedCount)} تصویر` : "هنوز تصویری بهینه نشده"}
        >
          {stats && stats.savedPercent > 0 ? (
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-success-light">
              <div className="h-full rounded-full bg-success" style={{ width: `${Math.min(100, stats.savedPercent)}%` }} />
            </div>
          ) : null}
        </StatCard>
        <StatCard
          icon={stats && stats.pending > 0 ? Loader2 : Wand2}
          spin={!!stats && stats.pending > 0}
          tone={stats && stats.pending > 0 ? "info" : stats && stats.failed > 0 ? "warning" : "default"}
          label="صف بهینه‌سازی (پس‌زمینه)"
          value={stats ? (stats.pending > 0 ? `${formatCount(stats.pending)} در صف` : "خالی") : "…"}
          hint={
            stats && stats.failed > 0
              ? `${formatCount(stats.failed)} مورد ناموفق`
              : stats && stats.pending > 0
                ? "در حال فشرده‌سازی و تبدیل به WebP…"
                : "همه تصاویر پردازش شده‌اند"
          }
        />
      </div>

      {/* Legacy images banner */}
      {optimizable > 0 ? (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gold-dark/30 bg-gradient-to-l from-gold-light/40 to-surface p-4">
          <span className="flex size-10 items-center justify-center rounded-xl bg-surface text-gold-dark shadow-soft">
            {stats && stats.failed > 0 && stats.unoptimized === 0 ? <AlertTriangle className="size-5" /> : <Wand2 className="size-5" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-text">
              {formatCount(optimizable)} تصویر هنوز بهینه نشده‌اند
            </p>
            <p className="text-xs text-text-secondary">
              تصاویر قدیمی یا ناموفق را با یک کلیک فشرده و به WebP تبدیل کنید. محصولاتی که از آن‌ها استفاده می‌کنند خودکار به‌روز می‌شوند.
            </p>
          </div>
          <button
            type="button"
            onClick={optimizeAll}
            disabled={optimizingAll}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-soft hover:bg-primary-hover disabled:opacity-60"
          >
            {optimizingAll ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            بهینه‌سازی همه
          </button>
        </div>
      ) : null}

      <MediaLibrary key={libraryKey} variant="page" accept="all" multiple onChanged={loadStats} />
    </div>
  );
}
