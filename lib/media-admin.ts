import { unlink } from "fs/promises";
import { prisma } from "@/lib/prisma";
import { storageFilePath, storagePublicUrl } from "@/lib/storage";
import type { Media } from "@/prisma/generated/prisma/client";

export type MediaUsage = {
  products: { id: string; name: string }[];
  categories: { id: string; name: string }[];
  brands: { id: string; name: string }[];
  banners: { id: string; title: string }[];
  total: number;
};

/** Every URL a media row can be referenced by (current + raw upload). */
function urlsOf(media: Pick<Media, "url" | "sourceFilename">): string[] {
  const urls = [media.url];
  if (media.sourceFilename) urls.push(storagePublicUrl("media", media.sourceFilename));
  return Array.from(new Set(urls));
}

/** Where is this file used? Shown before deleting, so nothing breaks silently. */
export async function findMediaUsage(media: Pick<Media, "url" | "sourceFilename">): Promise<MediaUsage> {
  const urls = urlsOf(media);
  const [images, categories, brands, banners] = await Promise.all([
    prisma.productImage.findMany({
      where: { path: { in: urls } },
      select: { product: { select: { id: true, name: true } } },
      take: 50,
    }),
    prisma.category.findMany({ where: { image: { in: urls } }, select: { id: true, name: true }, take: 20 }),
    prisma.brand.findMany({ where: { logo: { in: urls } }, select: { id: true, name: true }, take: 20 }),
    prisma.banner.findMany({ where: { image: { in: urls } }, select: { id: true, title: true }, take: 20 }),
  ]);

  const productMap = new Map<string, string>();
  for (const img of images) productMap.set(img.product.id.toString(), img.product.name);

  const usage: MediaUsage = {
    products: Array.from(productMap, ([id, name]) => ({ id, name })),
    categories: categories.map((c) => ({ id: c.id.toString(), name: c.name })),
    brands: brands.map((b) => ({ id: b.id.toString(), name: b.name })),
    banners: banners.map((b) => ({ id: b.id.toString(), title: b.title })),
    total: 0,
  };
  usage.total = usage.products.length + usage.categories.length + usage.brands.length + usage.banners.length;
  return usage;
}

async function safeUnlink(filename: string | null | undefined) {
  if (!filename) return;
  try {
    await unlink(storageFilePath("media", filename));
  } catch {
    // already gone
  }
}

/** Delete rows first (so a running job notices and discards), then their files. */
export async function deleteMediaRecords(
  rows: Pick<Media, "id" | "filename" | "sourceFilename">[]
): Promise<number> {
  if (rows.length === 0) return 0;
  const { count } = await prisma.media.deleteMany({ where: { id: { in: rows.map((r) => r.id) } } });
  await Promise.all(
    rows.flatMap((r) => [safeUnlink(r.filename), r.sourceFilename !== r.filename ? safeUnlink(r.sourceFilename) : null])
  );
  return count;
}

/**
 * Queue existing images (legacy uploads, or ones that failed) for WebP
 * optimization. Returns how many rows were queued.
 */
export async function requeueMediaForOptimization(ids: bigint[] | "all-unoptimized"): Promise<number> {
  const rows = await prisma.media.findMany({
    where: {
      ...(ids === "all-unoptimized" ? {} : { id: { in: ids } }),
      type: "image",
      mimeType: { not: "image/svg+xml" },
      // Already-optimized files are skipped: re-encoding would only lose quality.
      OR: [{ status: "failed" }, { status: "ready", processedAt: null }],
    },
    select: { id: true, filename: true, sourceFilename: true, size: true, status: true, processedAt: true },
    take: 5000,
  });

  let queued = 0;
  for (const row of rows) {
    // Failed rows still point at their raw file; ready rows use their current file as source.
    const source = row.status === "failed" ? row.sourceFilename ?? row.filename : row.filename;
    const res = await prisma.media.updateMany({
      where: { id: row.id, status: { in: ["ready", "failed"] } },
      data: {
        status: "pending",
        sourceFilename: source,
        originalSize: row.processedAt ? undefined : row.size,
        attempts: 0,
        processingError: null,
      },
    });
    queued += res.count;
  }
  return queued;
}

export async function getMediaStats() {
  const [byType, byStatus, saved, unoptimized] = await Promise.all([
    prisma.media.groupBy({ by: ["type"], _count: { _all: true }, _sum: { size: true } }),
    prisma.media.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.media.aggregate({
      where: { status: "ready", processedAt: { not: null }, originalSize: { not: null } },
      _sum: { size: true, originalSize: true },
      _count: { _all: true },
    }),
    prisma.media.count({
      where: { type: "image", mimeType: { not: "image/svg+xml" }, status: "ready", processedAt: null },
    }),
  ]);

  const typeCount = (t: string) => byType.find((r) => r.type === t)?._count._all ?? 0;
  const statusCount = (s: string) => byStatus.find((r) => r.status === s)?._count._all ?? 0;
  const totalSize = byType.reduce((sum, r) => sum + (r._sum.size ?? 0), 0);
  const optimizedOriginal = saved._sum.originalSize ?? 0;
  const optimizedSize = saved._sum.size ?? 0;

  return {
    total: byType.reduce((sum, r) => sum + r._count._all, 0),
    images: typeCount("image"),
    videos: typeCount("video"),
    totalSize,
    optimizedCount: saved._count._all,
    savedBytes: Math.max(0, optimizedOriginal - optimizedSize),
    savedPercent: optimizedOriginal > 0 ? Math.round((1 - optimizedSize / optimizedOriginal) * 100) : 0,
    pending: statusCount("pending") + statusCount("processing"),
    failed: statusCount("failed"),
    unoptimized,
  };
}
