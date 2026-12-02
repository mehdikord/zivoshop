import type { MediaItem } from "./media-helpers";

/** The server answers as soon as the raw file is stored; optimization runs later. */
export type MediaUploadResult = MediaItem;

export type UploadHandle = {
  promise: Promise<MediaUploadResult>;
  abort: () => void;
};

/**
 * Upload one media file with XHR (fetch has no upload-progress events).
 * The returned promise resolves right after the bytes reach the server —
 * the WebP conversion happens in the background, so there is no waiting.
 */
export function startMediaUpload(
  file: File,
  options: {
    folderId?: string;
    onProgress?: (percent: number, loaded: number, total: number) => void;
  } = {}
): UploadHandle {
  const xhr = new XMLHttpRequest();

  const promise = new Promise<MediaUploadResult>((resolve, reject) => {
    const fd = new FormData();
    fd.append("files", file);
    if (options.folderId) fd.append("folderId", options.folderId);

    xhr.open("POST", "/api/admin/media");

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable || !options.onProgress) return;
      const percent = Math.min(100, Math.round((event.loaded / event.total) * 100));
      options.onProgress(percent, event.loaded, event.total);
    };

    xhr.onload = () => {
      let json: { success?: boolean; message?: string; data?: MediaUploadResult[] } = {};
      try {
        json = JSON.parse(xhr.responseText) as typeof json;
      } catch {
        reject(new Error("پاسخ نامعتبر از سرور"));
        return;
      }
      if (xhr.status >= 200 && xhr.status < 300 && json.success && json.data?.[0]) {
        options.onProgress?.(100, file.size, file.size);
        resolve(json.data[0]);
        return;
      }
      if (xhr.status === 413) {
        reject(new Error("حجم فایل برای سرور زیاد است"));
        return;
      }
      reject(new Error(json.message || "خطا در آپلود"));
    };

    xhr.onerror = () => reject(new Error("خطا در ارتباط با سرور"));
    xhr.onabort = () => reject(new DOMException("آپلود لغو شد", "AbortError"));
    xhr.send(fd);
  });

  return { promise, abort: () => xhr.abort() };
}

/** Backwards-compatible helper used by forms that upload a single file. */
export function uploadMediaFile(
  file: File,
  options: { folderId?: string; onProgress?: (percent: number) => void } = {}
): Promise<MediaUploadResult> {
  return startMediaUpload(file, {
    folderId: options.folderId,
    onProgress: options.onProgress ? (p) => options.onProgress?.(p) : undefined,
  }).promise;
}
