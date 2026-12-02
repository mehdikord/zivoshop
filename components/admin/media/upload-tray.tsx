"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileVideo,
  Loader2,
  RotateCw,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBytes, formatCount } from "./media-helpers";
import type { UploadJob } from "./use-media-uploads";

type Props = {
  jobs: UploadJob[];
  summary: { active: number; done: number; failed: number; percent: number; isBusy: boolean };
  onCancel: (id: string) => void;
  onCancelAll: () => void;
  onRetry: (id: string) => void;
  onClear: () => void;
  /** floating = fixed bottom corner of the page, inline = inside a dialog. */
  variant?: "floating" | "inline";
};

function JobRow({ job, onCancel, onRetry }: { job: UploadJob; onCancel: () => void; onRetry: () => void }) {
  const active = job.status === "uploading" || job.status === "queued";
  const failed = job.status === "error" || job.status === "canceled";

  let label: React.ReactNode;
  if (job.status === "queued") label = <span className="inline-flex items-center gap-1"><Clock className="size-3" />در صف آپلود</span>;
  else if (job.status === "uploading")
    label = (
      <span className="tabular-nums">
        {formatCount(job.progress)}٪ · {formatBytes(job.loaded)} از {formatBytes(job.size)}
      </span>
    );
  else if (job.status === "done")
    label =
      job.result?.status === "pending" || job.result?.status === "processing" ? (
        <span className="inline-flex items-center gap-1 text-success"><Sparkles className="size-3" />آپلود شد · بهینه‌سازی در پس‌زمینه</span>
      ) : (
        <span className="inline-flex items-center gap-1 text-success"><CheckCircle2 className="size-3" />آپلود شد</span>
      );
  else label = <span className="text-destructive">{job.error ?? "خطا"}</span>;

  return (
    <li className="flex items-center gap-3 px-3 py-2.5">
      <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-secondary">
        {job.previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob preview
          <img src={job.previewUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-text-muted">
            <FileVideo className="size-4" aria-hidden />
          </span>
        )}
        {job.status === "done" ? (
          <span className="absolute inset-0 flex items-center justify-center bg-success/70 text-white">
            <CheckCircle2 className="size-4" aria-hidden />
          </span>
        ) : null}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-text" title={job.name}>{job.name}</p>
        <p className="mt-0.5 truncate text-[11px] text-text-muted">{label}</p>
        {active ? (
          <div
            className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-secondary"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={job.progress}
            aria-label={`پیشرفت آپلود ${job.name}`}
          >
            <div
              className={cn(
                "h-full rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-200",
                job.status === "queued" && "w-0"
              )}
              style={{ width: `${job.progress}%` }}
            />
          </div>
        ) : null}
      </div>
      {active ? (
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md p-1.5 text-text-muted hover:bg-surface-secondary hover:text-destructive"
          aria-label={`لغو آپلود ${job.name}`}
          title="لغو"
        >
          <X className="size-3.5" />
        </button>
      ) : failed && job.retryable ? (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md p-1.5 text-text-muted hover:bg-surface-secondary hover:text-primary"
          aria-label={`تلاش مجدد ${job.name}`}
          title="تلاش مجدد"
        >
          <RotateCw className="size-3.5" />
        </button>
      ) : failed ? (
        <AlertCircle className="size-4 shrink-0 text-destructive" aria-hidden />
      ) : null}
    </li>
  );
}

/**
 * Google-Drive-style upload panel. Only the transfer is shown as "busy":
 * once a file reaches the server it is marked done and optimization keeps
 * going in the background.
 */
export function UploadTray({ jobs, summary, onCancel, onCancelAll, onRetry, onClear, variant = "floating" }: Props) {
  const [collapsed, setCollapsed] = useState(false);
  if (jobs.length === 0) return null;

  const title = summary.isBusy
    ? `در حال آپلود ${formatCount(summary.active)} فایل`
    : summary.failed > 0 && summary.done === 0
      ? "آپلود ناموفق بود"
      : `${formatCount(summary.done)} فایل آپلود شد`;

  return (
    <section
      aria-live="polite"
      className={cn(
        "overflow-hidden rounded-2xl border border-border bg-surface shadow-soft-lg",
        variant === "floating" && "fixed bottom-4 end-4 z-40 w-[min(380px,calc(100vw-2rem))]"
      )}
    >
      <header className="flex items-center gap-3 bg-primary px-4 py-3 text-primary-foreground">
        {summary.isBusy ? (
          <Loader2 className="size-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden />
        ) : summary.failed > 0 && summary.done === 0 ? (
          <AlertCircle className="size-4 shrink-0" aria-hidden />
        ) : (
          <UploadCloud className="size-4 shrink-0" aria-hidden />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{title}</p>
          {summary.isBusy ? (
            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/25">
              <div
                className="h-full rounded-full bg-gold-light motion-safe:transition-[width] motion-safe:duration-300"
                style={{ width: `${summary.percent}%` }}
              />
            </div>
          ) : null}
        </div>
        {summary.isBusy ? (
          <span className="text-xs font-bold tabular-nums">{formatCount(summary.percent)}٪</span>
        ) : null}
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="rounded-md p-1 hover:bg-white/15"
          aria-label={collapsed ? "باز کردن" : "جمع کردن"}
          aria-expanded={!collapsed}
        >
          <ChevronDown className={cn("size-4 transition-transform", collapsed && "rotate-180")} />
        </button>
        {summary.isBusy ? (
          <button type="button" onClick={onCancelAll} className="rounded-md p-1 hover:bg-white/15" aria-label="لغو همه" title="لغو همه">
            <X className="size-4" />
          </button>
        ) : (
          <button type="button" onClick={onClear} className="rounded-md p-1 hover:bg-white/15" aria-label="بستن" title="بستن">
            <X className="size-4" />
          </button>
        )}
      </header>

      {!collapsed ? (
        <>
          <ul className="max-h-72 divide-y divide-border overflow-y-auto">
            {jobs.map((job) => (
              <JobRow key={job.id} job={job} onCancel={() => onCancel(job.id)} onRetry={() => onRetry(job.id)} />
            ))}
          </ul>
          <p className="flex items-start gap-2 border-t border-border bg-background px-4 py-2.5 text-[11px] leading-5 text-text-secondary">
            <Sparkles className="mt-0.5 size-3.5 shrink-0 text-gold-dark" aria-hidden />
            فقط تا پایان انتقال فایل صبر کنید؛ فشرده‌سازی و تبدیل به WebP در پس‌زمینه روی سرور انجام می‌شود و می‌توانید به کارتان ادامه دهید.
          </p>
        </>
      ) : null}
    </section>
  );
}
