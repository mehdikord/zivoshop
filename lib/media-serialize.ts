import type { Media, MediaFolder } from "@/prisma/generated/prisma/client";

type MediaWithFolder = Media & { folder?: Pick<MediaFolder, "id" | "name"> | null };

/** JSON shape of a media row shared by every admin media endpoint. */
export function serializeMedia(m: MediaWithFolder) {
  return {
    id: m.id.toString(),
    folderId: m.folderId?.toString() ?? null,
    folderName: m.folder?.name ?? null,
    filename: m.filename,
    originalName: m.originalName,
    url: m.url,
    type: m.type,
    mimeType: m.mimeType,
    size: m.size,
    originalSize: m.originalSize,
    width: m.width,
    height: m.height,
    alt: m.alt,
    status: m.status,
    dominantColor: m.dominantColor,
    processingError: m.processingError,
    processedAt: m.processedAt?.toISOString() ?? null,
    createdAt: m.createdAt?.toISOString() ?? null,
    updatedAt: m.updatedAt?.toISOString() ?? null,
  };
}

export type SerializedMedia = ReturnType<typeof serializeMedia>;
