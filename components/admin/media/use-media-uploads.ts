"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FILE_ACCEPT,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  type MediaAcceptType,
  type MediaItem,
} from "./media-helpers";
import { startMediaUpload, type UploadHandle } from "./upload-media-file";

export type UploadJobStatus = "queued" | "uploading" | "done" | "error" | "canceled";

export type UploadJob = {
  id: string;
  name: string;
  size: number;
  loaded: number;
  progress: number;
  status: UploadJobStatus;
  error?: string;
  /** Local object URL so the admin sees a thumbnail before the upload ends. */
  previewUrl?: string;
  isImage: boolean;
  /** False when the file was rejected before upload (nothing to resend). */
  retryable: boolean;
  result?: MediaItem;
  folderId?: string;
};

/** How many files travel over the network at the same time. */
const PARALLEL_UPLOADS = 3;

function validate(file: File, accept: MediaAcceptType): string | null {
  const allowed = FILE_ACCEPT[accept].split(",");
  const mime = (file.type || "").toLowerCase();
  if (!mime || !allowed.includes(mime)) return "نوع فایل پشتیبانی نمی‌شود";
  const limit = mime.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (file.size > limit) {
    return `حداکثر حجم ${Math.round(limit / 1024 / 1024).toLocaleString("fa-IR")} مگابایت است`;
  }
  return null;
}

/**
 * Client-side upload queue. Files are sent in parallel with live progress;
 * each one finishes as soon as the server has stored the raw bytes. The heavy
 * work (compression + WebP conversion) is dispatched to the server's
 * background worker, so the admin only waits for the network transfer.
 */
export function useMediaUploads(options: {
  accept?: MediaAcceptType;
  onUploaded?: (item: MediaItem, job: UploadJob) => void;
  onBatchDone?: (summary: { ok: number; failed: number }) => void;
}) {
  const { accept = "all" } = options;
  const [jobs, setJobs] = useState<UploadJob[]>([]);

  // Source of truth lives in refs so side effects never run inside setState.
  const jobsRef = useRef<UploadJob[]>([]);
  const files = useRef(new Map<string, File>());
  const handles = useRef(new Map<string, UploadHandle>());
  const batch = useRef({ ok: 0, failed: 0, pending: 0 });
  const callbacks = useRef(options);
  useEffect(() => {
    callbacks.current = options;
  });

  const commit = useCallback((next: UploadJob[]) => {
    jobsRef.current = next;
    setJobs(next);
  }, []);

  const patch = useCallback(
    (id: string, update: Partial<UploadJob>) => {
      commit(jobsRef.current.map((j) => (j.id === id ? { ...j, ...update } : j)));
    },
    [commit]
  );

  const settle = useCallback((ok: boolean) => {
    const b = batch.current;
    if (ok) b.ok++;
    else b.failed++;
    b.pending = Math.max(0, b.pending - 1);
    if (b.pending === 0) {
      const summary = { ok: b.ok, failed: b.failed };
      batch.current = { ok: 0, failed: 0, pending: 0 };
      callbacks.current.onBatchDone?.(summary);
    }
  }, []);

  const pumpRef = useRef<() => void>(() => undefined);
  const pump = useCallback(() => {
    const free = PARALLEL_UPLOADS - handles.current.size;
    if (free <= 0) return;
    const starting = jobsRef.current.filter((j) => j.status === "queued").slice(0, free);
    if (starting.length === 0) return;

    const startingIds = new Set(starting.map((j) => j.id));
    commit(jobsRef.current.map((j) => (startingIds.has(j.id) ? { ...j, status: "uploading" } : j)));

    for (const job of starting) {
      const file = files.current.get(job.id);
      if (!file) continue;
      const handle = startMediaUpload(file, {
        folderId: job.folderId,
        onProgress: (progress, loaded) => patch(job.id, { progress, loaded }),
      });
      handles.current.set(job.id, handle);
      handle.promise
        .then((item) => {
          handles.current.delete(job.id);
          files.current.delete(job.id);
          patch(job.id, { status: "done", progress: 100, loaded: job.size, result: item, retryable: false });
          callbacks.current.onUploaded?.(item, job);
          settle(true);
        })
        .catch((err: unknown) => {
          handles.current.delete(job.id);
          const aborted = err instanceof DOMException && err.name === "AbortError";
          patch(job.id, {
            status: aborted ? "canceled" : "error",
            error: aborted ? "لغو شد" : err instanceof Error ? err.message : "خطا در آپلود",
          });
          settle(false);
        })
        .finally(() => pumpRef.current());
    }
  }, [commit, patch, settle]);
  useEffect(() => {
    pumpRef.current = pump;
  }, [pump]);

  const enqueue = useCallback(
    (list: FileList | File[], opts: { folderId?: string } = {}) => {
      const incoming = Array.from(list);
      if (incoming.length === 0) return [];
      const created: UploadJob[] = incoming.map((file) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
        const error = validate(file, accept);
        const isImage = file.type.startsWith("image/");
        if (!error) files.current.set(id, file);
        return {
          id,
          name: file.name,
          size: file.size,
          loaded: 0,
          progress: 0,
          status: error ? "error" : "queued",
          error: error ?? undefined,
          isImage,
          retryable: !error,
          previewUrl: !error && isImage ? URL.createObjectURL(file) : undefined,
          folderId: opts.folderId,
        };
      });
      const valid = created.filter((j) => j.status === "queued").length;
      commit([...jobsRef.current, ...created]);
      if (valid > 0) {
        batch.current.pending += valid;
        batch.current.failed += created.length - valid;
        pump();
      } else {
        callbacks.current.onBatchDone?.({ ok: 0, failed: created.length });
      }
      return created;
    },
    [accept, commit, pump]
  );

  const cancel = useCallback(
    (id: string) => {
      const handle = handles.current.get(id);
      if (handle) {
        handle.abort();
        return;
      }
      const job = jobsRef.current.find((j) => j.id === id);
      if (job?.status === "queued") {
        patch(id, { status: "canceled", error: "لغو شد" });
        settle(false);
      }
    },
    [patch, settle]
  );

  const cancelAll = useCallback(() => {
    for (const job of jobsRef.current) {
      if (job.status === "queued" || job.status === "uploading") cancel(job.id);
    }
  }, [cancel]);

  const retry = useCallback(
    (id: string) => {
      const job = jobsRef.current.find((j) => j.id === id);
      if (!job || !files.current.has(id) || (job.status !== "error" && job.status !== "canceled")) return;
      batch.current.pending++;
      patch(id, { status: "queued", progress: 0, loaded: 0, error: undefined });
      pump();
    },
    [patch, pump]
  );

  const clearFinished = useCallback(() => {
    const keep: UploadJob[] = [];
    for (const j of jobsRef.current) {
      if (j.status === "queued" || j.status === "uploading") keep.push(j);
      else {
        if (j.previewUrl) URL.revokeObjectURL(j.previewUrl);
        files.current.delete(j.id);
      }
    }
    commit(keep);
  }, [commit]);

  // Abort transfers and release object URLs when the owner unmounts.
  useEffect(() => {
    const handleMap = handles.current;
    return () => {
      for (const j of jobsRef.current) if (j.previewUrl) URL.revokeObjectURL(j.previewUrl);
      for (const [, h] of handleMap) h.abort();
    };
  }, []);

  const summary = useMemo(() => {
    let total = 0;
    let loaded = 0;
    let active = 0;
    let done = 0;
    let failed = 0;
    for (const j of jobs) {
      if (j.status === "canceled") continue;
      if (j.status === "error") {
        failed++;
        continue;
      }
      total += j.size;
      loaded += j.status === "done" ? j.size : j.loaded;
      if (j.status === "done") done++;
      else active++;
    }
    return {
      active,
      done,
      failed,
      percent: total > 0 ? Math.round((loaded / total) * 100) : 0,
      isBusy: active > 0,
    };
  }, [jobs]);

  return { jobs, enqueue, cancel, cancelAll, retry, clearFinished, summary };
}
