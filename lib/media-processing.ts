/**
 * Background image optimization pipeline for the media library.
 *
 * Flow ("dispatch" style, similar to a queued job):
 *   1. The upload route stores the raw file, creates a `media` row with
 *      status = "pending" and immediately answers the admin.
 *   2. After the response is sent (`after()`), `dispatchMediaProcessing()`
 *      wakes an in-process worker that claims pending rows one by one,
 *      converts them to a compressed WebP with sharp, swaps the row to the
 *      optimized file and deletes the raw upload.
 *
 * The queue state lives in the database, so nothing is lost on a restart:
 * rows stuck in "processing" are re-queued, and the worker is woken again on
 * server start (instrumentation.ts) and whenever the admin polls statuses.
 */
import path from "path";
import { readFile, rename, unlink, writeFile } from "fs/promises";
import { prisma } from "@/lib/prisma";
import { storageFilePath, storagePublicUrl } from "@/lib/storage";

/* -------------------------------------------------------------------------- */
/*                                  Settings                                  */
/* -------------------------------------------------------------------------- */

function intEnv(name: string, fallback: number, min: number, max: number): number {
  const raw = Number.parseInt(process.env[name] ?? "", 10);
  if (!Number.isFinite(raw)) return fallback;
  return Math.min(max, Math.max(min, raw));
}

/** Longest edge in pixels. Larger photos are scaled down (never enlarged). */
const MAX_DIMENSION = intEnv("MEDIA_MAX_DIMENSION", 2560, 320, 8000);
/** WebP quality for photos. 80–85 is visually lossless for product shots. */
const WEBP_QUALITY = intEnv("MEDIA_WEBP_QUALITY", 82, 40, 100);
/** How many images are encoded in parallel (sharp itself is multi-threaded). */
const CONCURRENCY = intEnv("MEDIA_PROCESSING_CONCURRENCY", 2, 1, 8);
const MAX_ATTEMPTS = 3;
/** A row "processing" for longer than this is assumed orphaned (crash/restart). */
const STALE_AFTER_MS = 5 * 60 * 1000;

/** Raster formats we convert to WebP. SVG (vector) and video are left untouched. */
export const OPTIMIZABLE_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/pjpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
  "image/tiff",
  "image/bmp",
  "image/heic",
  "image/heif",
]);

export function isOptimizableImage(mime: string | null | undefined): boolean {
  return !!mime && OPTIMIZABLE_IMAGE_MIME.has(mime.toLowerCase());
}

export type MediaStatus = "pending" | "processing" | "ready" | "failed";

/* -------------------------------------------------------------------------- */
/*                              Queue singleton                               */
/* -------------------------------------------------------------------------- */

type QueueState = {
  draining: boolean;
  /** Set when a dispatch arrives while draining, so we loop once more. */
  rerun: boolean;
};

const globalForQueue = globalThis as unknown as { __zivoMediaQueue?: QueueState };
const queue: QueueState =
  globalForQueue.__zivoMediaQueue ?? (globalForQueue.__zivoMediaQueue = { draining: false, rerun: false });

/**
 * Wake the background worker. Never throws and never blocks the caller:
 * the drain loop runs detached and processes every pending row.
 */
export function dispatchMediaProcessing(): void {
  if (queue.draining) {
    queue.rerun = true;
    return;
  }
  queue.draining = true;
  void drain()
    .catch((error) => console.error("[media] worker crashed:", error))
    .finally(() => {
      queue.draining = false;
      if (queue.rerun) {
        queue.rerun = false;
        dispatchMediaProcessing();
      }
    });
}

export function isMediaWorkerBusy(): boolean {
  return queue.draining;
}

async function drain(): Promise<void> {
  await recoverStaleJobs();
  // Each lane keeps claiming jobs until the queue is empty.
  const lanes = Array.from({ length: CONCURRENCY }, async () => {
    for (;;) {
      const job = await claimNextJob();
      if (!job) return;
      await processJob(job);
    }
  });
  await Promise.all(lanes);
}

async function recoverStaleJobs(): Promise<void> {
  const staleBefore = new Date(Date.now() - STALE_AFTER_MS);
  await prisma.media.updateMany({
    where: { status: "processing", updatedAt: { lt: staleBefore }, attempts: { lt: MAX_ATTEMPTS } },
    data: { status: "pending" },
  });
  await prisma.media.updateMany({
    where: { status: "processing", updatedAt: { lt: staleBefore }, attempts: { gte: MAX_ATTEMPTS } },
    data: { status: "failed", processingError: "پردازش بیش از حد طول کشید" },
  });
}

type ClaimedJob = {
  id: bigint;
  sourceFilename: string;
  url: string;
  attempts: number;
};

async function claimNextJob(): Promise<ClaimedJob | null> {
  // Optimistic claim: try a few candidates in case another lane grabbed one.
  for (let tries = 0; tries < 5; tries++) {
    const candidate = await prisma.media.findFirst({
      where: { status: "pending" },
      orderBy: { id: "asc" },
      select: { id: true, sourceFilename: true, filename: true, url: true, attempts: true },
    });
    if (!candidate) return null;

    const claimed = await prisma.media.updateMany({
      where: { id: candidate.id, status: "pending" },
      data: { status: "processing", attempts: { increment: 1 } },
    });
    if (claimed.count === 1) {
      return {
        id: candidate.id,
        sourceFilename: candidate.sourceFilename ?? candidate.filename,
        url: candidate.url,
        attempts: candidate.attempts + 1,
      };
    }
  }
  return null;
}

/* -------------------------------------------------------------------------- */
/*                                 The job                                    */
/* -------------------------------------------------------------------------- */

function uniqueStem(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function toHex(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
}

async function processJob(job: ClaimedJob): Promise<void> {
  const sourcePath = storageFilePath("media", job.sourceFilename);
  const outputName = `${uniqueStem()}.webp`;
  const outputPath = storageFilePath("media", outputName);
  const tempPath = `${outputPath}.tmp`;

  try {
    const { default: sharp } = await import("sharp");
    const input = await readFile(sourcePath);

    const meta = await sharp(input, { animated: true, failOn: "none" }).metadata();
    const animated = (meta.pages ?? 1) > 1;
    const pageHeight = meta.pageHeight ?? meta.height ?? 0;
    const longest = Math.max(meta.width ?? 0, animated ? pageHeight : meta.height ?? 0);
    const needsResize = longest > MAX_DIMENSION;

    let pipeline = sharp(input, { animated, failOn: "none", limitInputPixels: 268_402_689 })
      .rotate() // honour EXIF orientation before metadata is stripped
      .toColourspace("srgb");

    if (needsResize) {
      pipeline = pipeline.resize({
        width: MAX_DIMENSION,
        height: MAX_DIMENSION,
        fit: "inside",
        withoutEnlargement: true,
      });
    }

    // Flat graphics (logos, icons, palette PNGs) keep crisp edges with deblocking.
    const isGraphic = meta.format === "png" && (meta.hasAlpha || meta.isPalette);
    const { data, info } = await pipeline
      .webp({
        quality: WEBP_QUALITY,
        alphaQuality: 90,
        effort: 5,
        smartSubsample: true,
        smartDeblock: isGraphic,
      })
      .toBuffer({ resolveWithObject: true });

    let output = data;
    // An already-optimized WebP can occasionally grow when re-encoded; keep the smaller one.
    if (meta.format === "webp" && !needsResize && input.length <= data.length) {
      output = input;
    }

    let dominantColor: string | null = null;
    try {
      const stats = await sharp(output).stats();
      dominantColor = `#${toHex(stats.dominant.r)}${toHex(stats.dominant.g)}${toHex(stats.dominant.b)}`;
    } catch {
      // placeholder colour is optional
    }

    await writeFile(tempPath, output);
    await rename(tempPath, outputPath);

    const finalHeight = animated ? info.pageHeight ?? info.height : info.height;
    const newUrl = storagePublicUrl("media", outputName);

    const updated = await prisma.media.updateMany({
      where: { id: job.id, status: "processing" },
      data: {
        status: "ready",
        filename: outputName,
        url: newUrl,
        mimeType: "image/webp",
        size: output.length,
        width: info.width,
        height: finalHeight,
        dominantColor,
        processingError: null,
        processedAt: new Date(),
      },
    });

    if (updated.count === 0) {
      // Row was deleted (or re-queued) while we were working — discard our output.
      await safeUnlink(outputPath);
      return;
    }

    await repointReferences(job.url, newUrl);
    if (path.basename(sourcePath) !== outputName && process.env.MEDIA_KEEP_ORIGINALS !== "true") {
      await safeUnlink(sourcePath);
    }
  } catch (error) {
    await safeUnlink(tempPath);
    await safeUnlink(outputPath);
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[media] optimizing #${job.id} failed (attempt ${job.attempts}):`, message);
    const finalFailure = job.attempts >= MAX_ATTEMPTS;
    await prisma.media
      .updateMany({
        where: { id: job.id, status: "processing" },
        data: {
          status: finalFailure ? "failed" : "pending",
          processingError: message.slice(0, 1000),
        },
      })
      .catch(() => undefined);
  }
}

/**
 * When a file moves from its raw URL to the optimized one, update every column
 * that may already point at the raw URL (the admin can pick an image while it
 * is still being processed). The /uploads route also redirects old URLs, so
 * anything not covered here keeps working.
 */
async function repointReferences(oldUrl: string, newUrl: string): Promise<void> {
  if (!oldUrl || oldUrl === newUrl) return;
  const updates = [
    prisma.productImage.updateMany({ where: { path: oldUrl }, data: { path: newUrl } }),
    prisma.category.updateMany({ where: { image: oldUrl }, data: { image: newUrl } }),
    prisma.brand.updateMany({ where: { logo: oldUrl }, data: { logo: newUrl } }),
    prisma.banner.updateMany({ where: { image: oldUrl }, data: { image: newUrl } }),
    prisma.productDetail.updateMany({ where: { src: oldUrl }, data: { src: newUrl } }),
    prisma.testimonial.updateMany({ where: { avatar: oldUrl }, data: { avatar: newUrl } }),
    prisma.productVideo.updateMany({ where: { poster: oldUrl }, data: { poster: newUrl } }),
  ];
  const results = await Promise.allSettled(updates);
  for (const r of results) {
    if (r.status === "rejected") console.error("[media] failed to repoint reference:", r.reason);
  }
}

async function safeUnlink(filePath: string): Promise<void> {
  try {
    await unlink(filePath);
  } catch {
    // already gone
  }
}

/* -------------------------------------------------------------------------- */
/*                           Helpers for the routes                           */
/* -------------------------------------------------------------------------- */

/** Fast header-only probe; returns nulls when the format is unknown. */
export async function probeImage(
  buffer: Buffer
): Promise<{ width: number | null; height: number | null }> {
  try {
    const { default: sharp } = await import("sharp");
    const meta = await sharp(buffer, { failOn: "none" }).metadata();
    const rotated = (meta.orientation ?? 1) >= 5; // EXIF 5–8 swap axes
    const width = meta.width ?? null;
    const height = meta.pageHeight ?? meta.height ?? null;
    return rotated ? { width: height, height: width } : { width, height };
  } catch {
    return { width: null, height: null };
  }
}

/**
 * Map raw upload URLs (that may have been optimized since) to the current URL.
 * Used when saving forms that picked an image while it was still processing.
 */
export async function resolveCurrentMediaUrls(urls: string[]): Promise<Map<string, string>> {
  const prefix = "/uploads/media/";
  const rawNames = Array.from(
    new Set(urls.filter((u) => u.startsWith(prefix)).map((u) => u.slice(prefix.length)))
  );
  const map = new Map<string, string>();
  if (rawNames.length === 0) return map;
  const rows = await prisma.media.findMany({
    where: { sourceFilename: { in: rawNames } },
    select: { sourceFilename: true, url: true },
  });
  for (const row of rows) {
    if (row.sourceFilename) map.set(`${prefix}${row.sourceFilename}`, row.url);
  }
  return map;
}
