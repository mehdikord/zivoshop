export type MediaStatus = "pending" | "processing" | "ready" | "failed";

export interface MediaItem {
  id: string;
  folderId: string | null;
  folderName: string | null;
  filename: string;
  originalName: string;
  url: string;
  type: "image" | "video";
  mimeType: string | null;
  size: number;
  /** Bytes of the file as uploaded (before WebP optimization). */
  originalSize?: number | null;
  width: number | null;
  height: number | null;
  alt: string | null;
  status?: MediaStatus;
  dominantColor?: string | null;
  processingError?: string | null;
  processedAt?: string | null;
  createdAt: string | null;
  updatedAt?: string | null;
}

export interface MediaUsage {
  products: { id: string; name: string }[];
  categories: { id: string; name: string }[];
  brands: { id: string; name: string }[];
  banners: { id: string; title: string }[];
  total: number;
}

export interface MediaFolder {
  id: string;
  name: string;
  count: number;
  createdAt: string | null;
}

export interface MediaStats {
  total: number;
  images: number;
  videos: number;
  totalSize: number;
  optimizedCount: number;
  savedBytes: number;
  savedPercent: number;
  pending: number;
  failed: number;
  unoptimized: number;
}

export type MediaAcceptType = "image" | "video" | "all";
export type MediaSort = "newest" | "oldest" | "largest" | "smallest" | "name";
export type MediaStatusFilter = "" | "optimized" | "processing" | "failed" | "unoptimized";

export const MEDIA_SORT_OPTIONS: { value: MediaSort; label: string }[] = [
  { value: "newest", label: "جدیدترین" },
  { value: "oldest", label: "قدیمی‌ترین" },
  { value: "largest", label: "بیشترین حجم" },
  { value: "smallest", label: "کمترین حجم" },
  { value: "name", label: "نام (الفبا)" },
];

export const MEDIA_STATUS_OPTIONS: { value: MediaStatusFilter; label: string }[] = [
  { value: "", label: "همه وضعیت‌ها" },
  { value: "optimized", label: "بهینه‌شده" },
  { value: "processing", label: "در حال بهینه‌سازی" },
  { value: "unoptimized", label: "بهینه‌نشده (قدیمی)" },
  { value: "failed", label: "ناموفق" },
];

export const FILE_ACCEPT: Record<MediaAcceptType, string> = {
  image: "image/jpeg,image/png,image/webp,image/gif,image/svg+xml,image/avif,image/heic,image/heif,image/tiff,image/bmp",
  video: "video/mp4,video/webm,video/ogg,video/quicktime",
  all: "image/jpeg,image/png,image/webp,image/gif,image/svg+xml,image/avif,image/heic,image/heif,image/tiff,image/bmp,video/mp4,video/webm,video/ogg,video/quicktime",
};

export const MAX_IMAGE_BYTES = 40 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

const faNumber = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 });

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes) return "۰ B";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${faNumber.format(unit === 0 ? value : Math.round(value * 10) / 10)} ${units[unit]}`;
}

export function formatCount(n: number): string {
  return n.toLocaleString("fa-IR");
}

export function formatMediaDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr).toLocaleDateString("fa-IR", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "—";
  }
}

export function isAllowedType(type: string, accept: MediaAcceptType): boolean {
  if (accept === "all") return true;
  return type === accept;
}

export function isProcessing(item: Pick<MediaItem, "status">): boolean {
  return item.status === "pending" || item.status === "processing";
}

/** Percentage saved by optimization, or null when nothing was optimized. */
export function savedPercent(item: Pick<MediaItem, "size" | "originalSize" | "processedAt">): number | null {
  if (!item.processedAt || !item.originalSize || item.originalSize <= 0) return null;
  const pct = Math.round((1 - item.size / item.originalSize) * 100);
  return pct > 0 ? pct : null;
}

export function fileExtension(item: Pick<MediaItem, "filename" | "mimeType">): string {
  const fromName = item.filename.split(".").pop()?.toUpperCase();
  if (fromName && fromName.length <= 5) return fromName.replace("-RAW", "");
  return item.mimeType?.split("/").pop()?.toUpperCase() ?? "";
}

export function absoluteUrl(url: string): string {
  if (typeof window === "undefined" || /^https?:\/\//.test(url)) return url;
  return `${window.location.origin}${url}`;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
