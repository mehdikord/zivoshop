import { NextRequest, NextResponse, after } from "next/server";
import { writeFile } from "fs/promises";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/prisma/generated/prisma/client";
import { verifyAdminToken } from "@/lib/auth";
import { toEnglishDigits } from "@/lib/utils";
import { ensureStorageDir, storageFilePath, storagePublicUrl } from "@/lib/storage";
import { serializeMedia } from "@/lib/media-serialize";
import { logActivity, extractIp, extractUserAgent, ActivityActions } from "@/lib/activity-logger";
import {
  dispatchMediaProcessing,
  isOptimizableImage,
  probeImage,
} from "@/lib/media-processing";

export const runtime = "nodejs";

const ALLOWED_IMAGE_MIME = [
  "image/jpeg",
  "image/jpg",
  "image/pjpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "image/avif",
  "image/tiff",
  "image/bmp",
  "image/heic",
  "image/heif",
];
const ALLOWED_VIDEO_MIME = ["video/mp4", "video/webm", "video/ogg", "video/quicktime"];

/** Raw images may be large: they are compressed in the background. */
const MAX_IMAGE_SIZE = 40 * 1024 * 1024; // 40MB
const MAX_VIDEO_SIZE = 100 * 1024 * 1024; // 100MB

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/pjpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
  "image/avif": "avif",
  "image/tiff": "tiff",
  "image/bmp": "bmp",
  "image/heic": "heic",
  "image/heif": "heif",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/ogg": "ogv",
  "video/quicktime": "mov",
};

const SORTS: Record<string, Prisma.MediaOrderByWithRelationInput[]> = {
  newest: [{ createdAt: "desc" }, { id: "desc" }],
  oldest: [{ createdAt: "asc" }, { id: "asc" }],
  largest: [{ size: "desc" }, { id: "desc" }],
  smallest: [{ size: "asc" }, { id: "asc" }],
  name: [{ originalName: "asc" }, { id: "asc" }],
};

export async function GET(request: NextRequest) {
  const admin = await verifyAdminToken();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1") || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get("pageSize") ?? "24") || 24));
  const search = (searchParams.get("search") ?? "").trim();
  const type = searchParams.get("type") ?? "";
  const folderId = toEnglishDigits(searchParams.get("folderId") ?? "");
  const status = searchParams.get("status") ?? "";
  const sort = SORTS[searchParams.get("sort") ?? "newest"] ?? SORTS.newest!;

  const where: Prisma.MediaWhereInput = {};
  if (search) {
    where.OR = [
      { originalName: { contains: search } },
      { filename: { contains: search } },
      { alt: { contains: search } },
    ];
  }
  if (type === "image" || type === "video") where.type = type;
  if (folderId === "none") {
    where.folderId = null;
  } else if (/^\d+$/.test(folderId)) {
    where.folderId = BigInt(folderId);
  }
  switch (status) {
    case "processing":
      where.status = { in: ["pending", "processing"] };
      break;
    case "failed":
      where.status = "failed";
      break;
    case "optimized":
      where.status = "ready";
      where.processedAt = { not: null };
      break;
    case "unoptimized":
      // Legacy images uploaded before the pipeline existed.
      where.status = "ready";
      where.processedAt = null;
      where.type = "image";
      where.mimeType = { not: "image/svg+xml" };
      break;
  }

  const [media, total] = await Promise.all([
    prisma.media.findMany({
      where,
      orderBy: sort,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { folder: { select: { id: true, name: true } } },
    }),
    prisma.media.count({ where }),
  ]);

  return NextResponse.json({
    success: true,
    data: media.map(serializeMedia),
    meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
  });
}

/**
 * Store the raw upload and return immediately. Raster images are queued for
 * background WebP optimization; the admin never waits for compression.
 */
export async function POST(request: NextRequest) {
  const admin = await verifyAdminToken();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const files = formData.getAll("files").filter((f): f is File => f instanceof File);
    const folderIdRaw = toEnglishDigits((formData.get("folderId") as string | null) ?? "");

    if (files.length === 0) {
      return NextResponse.json({ success: false, message: "فایلی ارسال نشد" }, { status: 400 });
    }

    let folderId: bigint | null = null;
    if (/^\d+$/.test(folderIdRaw)) {
      const folder = await prisma.mediaFolder.findUnique({ where: { id: BigInt(folderIdRaw) } });
      if (!folder) {
        return NextResponse.json({ success: false, message: "پوشه یافت نشد" }, { status: 404 });
      }
      folderId = folder.id;
    }

    await ensureStorageDir("media");

    const uploaded: ReturnType<typeof serializeMedia>[] = [];
    const rejected: { name: string; reason: string }[] = [];
    let queued = 0;

    for (const file of files) {
      const mime = (file.type || "").toLowerCase();
      const isImage = ALLOWED_IMAGE_MIME.includes(mime);
      const isVideo = ALLOWED_VIDEO_MIME.includes(mime);
      if (!isImage && !isVideo) {
        rejected.push({ name: file.name, reason: "نوع فایل پشتیبانی نمی‌شود" });
        continue;
      }
      const limit = isImage ? MAX_IMAGE_SIZE : MAX_VIDEO_SIZE;
      if (file.size > limit) {
        rejected.push({
          name: file.name,
          reason: `حجم فایل بیش از ${Math.round(limit / 1024 / 1024)} مگابایت است`,
        });
        continue;
      }

      const fromName = (file.name.split(".").pop() ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const ext = EXT_BY_MIME[mime] ?? (fromName || (isImage ? "jpg" : "mp4"));
      const stem = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const willOptimize = isImage && isOptimizableImage(mime);
      // Raw uploads waiting for optimization get a recognizable suffix.
      const filename = willOptimize ? `${stem}-raw.${ext}` : `${stem}.${ext}`;
      const buffer = Buffer.from(await file.arrayBuffer());
      await writeFile(storageFilePath("media", filename), buffer);

      let width: number | null = null;
      let height: number | null = null;
      if (isImage && mime !== "image/svg+xml") {
        ({ width, height } = await probeImage(buffer));
      } else if (mime === "image/svg+xml") {
        const text = buffer.toString("utf8", 0, Math.min(buffer.length, 4096));
        const w = /\bwidth="?(\d+(?:\.\d+)?)/.exec(text)?.[1];
        const h = /\bheight="?(\d+(?:\.\d+)?)/.exec(text)?.[1];
        width = w ? Math.round(Number(w)) : null;
        height = h ? Math.round(Number(h)) : null;
      }

      const baseName = file.name.replace(/\.[^.]+$/, "").slice(0, 240) || "file";
      const created = await prisma.media.create({
        data: {
          folderId,
          filename,
          originalName: baseName,
          url: storagePublicUrl("media", filename),
          type: isImage ? "image" : "video",
          mimeType: mime || null,
          size: file.size,
          originalSize: file.size,
          width,
          height,
          alt: baseName,
          status: willOptimize ? "pending" : "ready",
          sourceFilename: willOptimize ? filename : null,
        },
        include: { folder: { select: { id: true, name: true } } },
      });
      if (willOptimize) queued++;
      uploaded.push(serializeMedia(created));
    }

    if (queued > 0) {
      // Dispatch: compression starts only after the response has been sent.
      after(() => dispatchMediaProcessing());
    }

    if (uploaded.length > 0) {
      logActivity({
        userType: "admin",
        userId: admin.id,
        action: ActivityActions.MEDIA_UPLOADED,
        subjectType: "Media",
        properties: { count: uploaded.length, files: uploaded.map((u) => u.originalName) },
        ipAddress: extractIp(request.headers),
        userAgent: extractUserAgent(request.headers),
      });
    }

    if (uploaded.length === 0) {
      return NextResponse.json(
        { success: false, message: rejected[0]?.reason ?? "فایل پذیرفته نشد", rejected },
        { status: 422 }
      );
    }

    return NextResponse.json(
      { success: true, data: uploaded, count: uploaded.length, queued, rejected },
      { status: 201 }
    );
  } catch (error) {
    console.error("Media upload error:", error);
    return NextResponse.json({ success: false, message: "خطا در آپلود فایل" }, { status: 500 });
  }
}
