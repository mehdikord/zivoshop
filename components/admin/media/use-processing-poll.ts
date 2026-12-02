"use client";

import { useEffect, useRef } from "react";
import type { MediaItem } from "./media-helpers";

/**
 * While some media items are still being optimized on the server, poll their
 * status and hand every fresh row back to the caller. Stops by itself once
 * the given id list is empty.
 */
export function useProcessingPoll(
  ids: string[],
  onUpdate: (items: MediaItem[], missing: string[]) => void,
  intervalMs = 2500
) {
  const callback = useRef(onUpdate);
  useEffect(() => {
    callback.current = onUpdate;
  });

  const key = [...new Set(ids)].sort().join(",");

  useEffect(() => {
    if (!key) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const tick = async () => {
      try {
        const res = await fetch(`/api/admin/media/status?ids=${key}`, { cache: "no-store" });
        const json = (await res.json()) as { success?: boolean; data?: MediaItem[]; missing?: string[] };
        if (!stopped && json.success) callback.current(json.data ?? [], json.missing ?? []);
      } catch {
        // transient network error — try again on the next tick
      }
      if (!stopped) timer = setTimeout(tick, intervalMs);
    };

    timer = setTimeout(tick, intervalMs);
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, [key, intervalMs]);
}
