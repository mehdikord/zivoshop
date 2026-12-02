"use client";

import { useState } from "react";
import { AlertTriangle, Film, Play, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { isProcessing, type MediaItem } from "./media-helpers";

/** Thumbnail with a colour placeholder, video poster and processing overlay. */
export function MediaThumb({
  item,
  className,
  showStatus = true,
  fit = "cover",
}: {
  item: MediaItem;
  className?: string;
  showStatus?: boolean;
  fit?: "cover" | "contain";
}) {
  const [loaded, setLoaded] = useState(false);
  const [broken, setBroken] = useState(false);
  const processing = isProcessing(item);

  return (
    <div
      className={cn("relative h-full w-full overflow-hidden bg-surface-secondary", className)}
      style={item.dominantColor ? { backgroundColor: item.dominantColor } : undefined}
    >
      {item.type === "video" ? (
        <>
          <video
            src={`${item.url}#t=0.5`}
            preload="metadata"
            muted
            playsInline
            className={cn("h-full w-full", fit === "cover" ? "object-cover" : "object-contain")}
          />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex size-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm">
              <Play className="size-4 fill-current" aria-hidden />
            </span>
          </span>
        </>
      ) : broken ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-text-muted">
          <Film className="size-6" aria-hidden />
          <span className="text-[10px]">پیش‌نمایش در دسترس نیست</span>
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- admin thumbnails of arbitrary uploads
        <img
          src={item.url}
          alt={item.alt ?? item.originalName}
          loading="lazy"
          decoding="async"
          draggable={false}
          onLoad={() => setLoaded(true)}
          onError={() => setBroken(true)}
          className={cn(
            "h-full w-full transition-opacity duration-300",
            fit === "cover" ? "object-cover" : "object-contain",
            loaded ? "opacity-100" : "opacity-0"
          )}
        />
      )}

      {showStatus && processing ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/35 text-white backdrop-blur-[1px]">
          <span className="relative flex size-8 items-center justify-center">
            <span className="absolute inset-0 animate-ping rounded-full bg-white/30 motion-reduce:animate-none" />
            <Sparkles className="relative size-4" aria-hidden />
          </span>
          <span className="rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-medium">در حال بهینه‌سازی…</span>
        </div>
      ) : null}

      {showStatus && item.status === "failed" ? (
        <span
          className="absolute bottom-1.5 start-1.5 inline-flex items-center gap-1 rounded-full bg-destructive px-1.5 py-0.5 text-[10px] font-medium text-white"
          title={item.processingError ?? undefined}
        >
          <AlertTriangle className="size-3" aria-hidden />
          بهینه نشد
        </span>
      ) : null}
    </div>
  );
}
