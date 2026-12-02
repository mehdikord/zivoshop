"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRightToLine,
  Check,
  CheckSquare,
  ChevronDown,
  Clipboard,
  Folder,
  FolderOpen,
  FolderPlus,
  Images,
  Info,
  LayoutGrid,
  Link2,
  List,
  Loader2,
  MoreVertical,
  Pencil,
  Rows3,
  Search,
  Sparkles,
  Trash2,
  Upload,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  FILE_ACCEPT,
  MEDIA_SORT_OPTIONS,
  MEDIA_STATUS_OPTIONS,
  absoluteUrl,
  copyText,
  fileExtension,
  formatBytes,
  formatCount,
  formatMediaDate,
  isAllowedType,
  isProcessing,
  savedPercent,
  type MediaAcceptType,
  type MediaFolder,
  type MediaItem,
  type MediaSort,
  type MediaStatusFilter,
} from "./media-helpers";
import { MediaThumb } from "./media-thumb";
import { MediaDetailsPanel } from "./media-details-panel";
import { UploadTray } from "./upload-tray";
import { useMediaUploads } from "./use-media-uploads";
import { useProcessingPoll } from "./use-processing-poll";

const PAGE_SIZE = 40;

type ViewMode = "grid" | "list";
type Density = "comfortable" | "compact";

export interface MediaLibraryProps {
  /** page = full media manager, picker = embedded in the selection dialog. */
  variant: "page" | "picker";
  accept?: MediaAcceptType;
  multiple?: boolean;
  /** Fires whenever the selection changes (used by the picker footer). */
  onSelectionChange?: (items: MediaItem[]) => void;
  /** Picker only: double-click on a file confirms it immediately. */
  onQuickPick?: (item: MediaItem) => void;
  /** Something changed on the server (upload, delete, optimize…). */
  onChanged?: () => void;
  className?: string;
}

function readPref<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const v = window.localStorage.getItem(key);
    return v && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
  } catch {
    return fallback;
  }
}

function writePref(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // storage unavailable (private mode) — preference just isn't remembered
  }
}

const controlClass =
  "h-9 rounded-lg border border-border bg-surface px-3 text-sm text-text outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15";

export function MediaLibrary({
  variant,
  accept = "all",
  multiple = true,
  onSelectionChange,
  onQuickPick,
  onChanged,
  className,
}: MediaLibraryProps) {
  const isPicker = variant === "picker";

  /* ------------------------------- Data state ------------------------------ */
  const [folders, setFolders] = useState<MediaFolder[]>([]);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  /* -------------------------------- Filters -------------------------------- */
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<MediaAcceptType>(accept);
  const [statusFilter, setStatusFilter] = useState<MediaStatusFilter>("");
  const [sort, setSort] = useState<MediaSort>("newest");
  const [folderId, setFolderId] = useState("");
  const [view, setView] = useState<ViewMode>("grid");
  const [density, setDensity] = useState<Density>("comfortable");

  /* ------------------------------- Selection ------------------------------- */
  const [selected, setSelected] = useState<MediaItem[]>([]);
  const lastIndex = useRef<number | null>(null);
  const [details, setDetails] = useState<MediaItem | null>(null);

  /* -------------------------------- Dialogs -------------------------------- */
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [renameTarget, setRenameTarget] = useState<MediaFolder | null>(null);
  const [deleteFolderTarget, setDeleteFolderTarget] = useState<MediaFolder | null>(null);
  const [moveOpen, setMoveOpen] = useState(false);
  const [moveFolderId, setMoveFolderId] = useState("");
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);

  const fileInput = useRef<HTMLInputElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const requestId = useRef(0);

  const effectiveType: MediaAcceptType = accept === "all" ? typeFilter : accept;
  const uploadFolderId = folderId && folderId !== "none" ? folderId : undefined;

  /* ----------------------------- Preferences ------------------------------- */
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from localStorage after mount
    setView(readPref(`media:view:${variant}`, ["grid", "list"] as const, "grid"));
    setDensity(readPref(`media:density:${variant}`, ["comfortable", "compact"] as const, "comfortable"));
  }, [variant]);

  const changeView = (v: ViewMode) => {
    setView(v);
    writePref(`media:view:${variant}`, v);
  };
  const changeDensity = (d: Density) => {
    setDensity(d);
    writePref(`media:density:${variant}`, d);
  };

  /* ------------------------------- Loading --------------------------------- */
  const loadFolders = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/media/folders");
      const json = await res.json();
      if (json.success) setFolders(json.data);
    } catch {
      // folders are optional for browsing
    }
  }, []);

  const buildParams = useCallback(
    (page: number) => {
      const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE), sort });
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (effectiveType !== "all") params.set("type", effectiveType);
      if (folderId) params.set("folderId", folderId);
      if (statusFilter) params.set("status", statusFilter);
      return params;
    },
    [debouncedSearch, effectiveType, folderId, sort, statusFilter]
  );

  const loadFirstPage = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/media?${buildParams(1)}`);
      const json = await res.json();
      if (id !== requestId.current) return;
      if (json.success) {
        setItems(json.data);
        setMeta({ total: json.meta.total, page: 1, totalPages: json.meta.totalPages });
      } else {
        toast.error(json.message || "خطا در دریافت رسانه");
      }
    } catch {
      if (id === requestId.current) toast.error("خطا در دریافت رسانه");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [buildParams]);

  const loadMore = useCallback(async () => {
    if (loadingMore || loading || meta.page >= meta.totalPages) return;
    const id = requestId.current;
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/admin/media?${buildParams(meta.page + 1)}`);
      const json = await res.json();
      if (id !== requestId.current || !json.success) return;
      setItems((prev) => {
        const seen = new Set(prev.map((i) => i.id));
        return [...prev, ...(json.data as MediaItem[]).filter((i) => !seen.has(i.id))];
      });
      setMeta({ total: json.meta.total, page: meta.page + 1, totalPages: json.meta.totalPages });
    } catch {
      toast.error("خطا در بارگذاری موارد بیشتر");
    } finally {
      setLoadingMore(false);
    }
  }, [buildParams, loading, loadingMore, meta.page, meta.totalPages]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetching
    loadFolders();
  }, [loadFolders]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetching on filter change
    loadFirstPage();
  }, [loadFirstPage]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  // Infinite scroll
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) loadMore();
    }, { rootMargin: "400px" });
    io.observe(el);
    return () => io.disconnect();
  }, [loadMore]);

  useEffect(() => {
    onSelectionChange?.(selected);
  }, [selected, onSelectionChange]);

  /* ------------------------- Background processing ------------------------- */
  const processingIds = useMemo(
    () => [...items, ...selected].filter(isProcessing).map((i) => i.id),
    [items, selected]
  );

  // The poll hook keeps the latest callback in a ref, so no memoization needed.
  const mergeFresh = (fresh: MediaItem[], missing: string[]) => {
    const byId = new Map(fresh.map((i) => [i.id, i]));
    const gone = new Set(missing);
    // Only processing ids are polled, so any settled row has just finished.
    const finished = fresh.some((i) => !isProcessing(i));
    setItems((prev) => prev.filter((i) => !gone.has(i.id)).map((i) => byId.get(i.id) ?? i));
    setSelected((prev) => prev.filter((i) => !gone.has(i.id)).map((i) => byId.get(i.id) ?? i));
    setDetails((prev) => (prev ? byId.get(prev.id) ?? prev : prev));
    if (finished || gone.size > 0) onChanged?.();
  };

  useProcessingPoll(processingIds, mergeFresh);

  /* -------------------------------- Uploads -------------------------------- */
  const matchesView = useCallback(
    (item: MediaItem) => {
      if (!isAllowedType(item.type, effectiveType)) return false;
      if (folderId === "none" && item.folderId) return false;
      if (folderId && folderId !== "none" && item.folderId !== folderId) return false;
      if (statusFilter && statusFilter !== "processing") return false;
      if (statusFilter === "processing" && !isProcessing(item)) return false;
      if (debouncedSearch && !item.originalName.includes(debouncedSearch)) return false;
      return true;
    },
    [debouncedSearch, effectiveType, folderId, statusFilter]
  );

  const uploads = useMediaUploads({
    accept,
    onUploaded: (item) => {
      if (matchesView(item) || isPicker) {
        setItems((prev) => (prev.some((i) => i.id === item.id) ? prev : [item, ...prev]));
        setMeta((m) => ({ ...m, total: m.total + 1 }));
      }
      // In the picker, freshly uploaded files are selected automatically.
      if (isPicker && isAllowedType(item.type, accept)) {
        setSelected((prev) => (multiple ? [...prev.filter((p) => p.id !== item.id), item] : [item]));
      }
    },
    onBatchDone: ({ ok, failed }) => {
      if (ok > 0) {
        toast.success(`${formatCount(ok)} فایل آپلود شد`, {
          description: "بهینه‌سازی و تبدیل به WebP در پس‌زمینه انجام می‌شود.",
        });
        loadFolders();
        onChanged?.();
      }
      if (failed > 0) toast.error(`${formatCount(failed)} فایل آپلود نشد`);
    },
  });

  const enqueueUpload = uploads.enqueue;
  const startUpload = (files: FileList | File[] | null | undefined) => {
    if (!files || files.length === 0) return;
    uploads.enqueue(files, { folderId: uploadFolderId });
  };

  // Paste images straight from the clipboard (media page only).
  useEffect(() => {
    if (isPicker) return;
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const files = Array.from(e.clipboardData?.files ?? []);
      if (files.length > 0) {
        e.preventDefault();
        enqueueUpload(files, { folderId: uploadFolderId });
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [isPicker, enqueueUpload, uploadFolderId]);

  /* -------------------------- Drag & drop upload --------------------------- */
  const hasFiles = (e: React.DragEvent) => Array.from(e.dataTransfer.types).includes("Files");
  const onDragEnter = (e: React.DragEvent) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth.current++;
    setDragging(true);
  };
  const onDragLeave = (e: React.DragEvent) => {
    if (!hasFiles(e)) return;
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setDragging(false);
  };
  const onDrop = (e: React.DragEvent) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    startUpload(e.dataTransfer.files);
  };

  /* ------------------------------- Selection ------------------------------- */
  const selectedIds = useMemo(() => new Set(selected.map((s) => s.id)), [selected]);
  const selectionMode = !isPicker && selected.length > 0;

  const toggle = (item: MediaItem, index: number, shift = false) => {
    if (isPicker && !multiple) {
      setSelected((prev) => (prev[0]?.id === item.id ? [] : [item]));
      lastIndex.current = index;
      return;
    }
    if (shift && lastIndex.current !== null) {
      const [from, to] = [Math.min(lastIndex.current, index), Math.max(lastIndex.current, index)];
      const range = items.slice(from, to + 1).filter((i) => isAllowedType(i.type, accept));
      setSelected((prev) => {
        const ids = new Set(prev.map((p) => p.id));
        return [...prev, ...range.filter((r) => !ids.has(r.id))];
      });
    } else {
      setSelected((prev) => (prev.some((p) => p.id === item.id) ? prev.filter((p) => p.id !== item.id) : [...prev, item]));
    }
    lastIndex.current = index;
  };

  const handleCardClick = (item: MediaItem, index: number, e: React.MouseEvent) => {
    if (isPicker) {
      toggle(item, index, e.shiftKey);
      return;
    }
    if (e.shiftKey || e.ctrlKey || e.metaKey || selectionMode) {
      toggle(item, index, e.shiftKey);
      return;
    }
    setDetails(item);
  };

  const allLoadedSelected = items.length > 0 && items.every((i) => selectedIds.has(i.id));
  const selectAllLoaded = () => setSelected(allLoadedSelected ? [] : items.filter((i) => isAllowedType(i.type, accept)));

  // Keyboard shortcuts on the media page.
  useEffect(() => {
    if (isPicker) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if (e.key === "Escape" && selected.length > 0 && !details) setSelected([]);
      if (typing) return;
      if (e.key === "/") {
        e.preventDefault();
        searchInput.current?.focus();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a" && items.length > 0) {
        e.preventDefault();
        setSelected(items);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [details, isPicker, items, selected.length]);

  /* ------------------------------ Item updates ----------------------------- */
  const replaceItem = (item: MediaItem) => {
    const inView = matchesView(item);
    setItems((prev) => (inView ? prev.map((i) => (i.id === item.id ? { ...i, ...item } : i)) : prev.filter((i) => i.id !== item.id)));
    setSelected((prev) => prev.map((i) => (i.id === item.id ? { ...i, ...item } : i)));
    setDetails((prev) => (prev?.id === item.id ? { ...prev, ...item } : prev));
    loadFolders();
  };

  const removeItems = (ids: string[]) => {
    const gone = new Set(ids);
    setItems((prev) => prev.filter((i) => !gone.has(i.id)));
    setSelected((prev) => prev.filter((i) => !gone.has(i.id)));
    setMeta((m) => ({ ...m, total: Math.max(0, m.total - ids.length) }));
    loadFolders();
    onChanged?.();
  };

  const bulk = async (body: Record<string, unknown>) => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/media/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!json.success) {
        toast.error(json.message || "عملیات انجام نشد");
        return null;
      }
      return json.data as { count: number };
    } catch {
      toast.error("خطای شبکه");
      return null;
    } finally {
      setBusy(false);
    }
  };

  const optimize = async (ids: string[]) => {
    const result = await bulk({ action: "optimize", ids });
    if (!result) return;
    if (result.count === 0) {
      toast.info("فایل قابل بهینه‌سازی‌ای انتخاب نشده است", { description: "فایل‌های بهینه‌شده، SVG و ویدئو نیازی به این کار ندارند." });
      return;
    }
    toast.success(`${formatCount(result.count)} تصویر به صف بهینه‌سازی اضافه شد`);
    const queued = new Set(ids);
    const mark = (i: MediaItem): MediaItem =>
      queued.has(i.id) && i.type === "image" && i.mimeType !== "image/svg+xml" && (i.status === "failed" || !i.processedAt)
        ? { ...i, status: "pending" }
        : i;
    setItems((prev) => prev.map(mark));
    setSelected((prev) => prev.map(mark));
    setDetails((prev) => (prev ? mark(prev) : prev));
    onChanged?.();
  };

  const moveSelected = async () => {
    const ids = selected.map((s) => s.id);
    const result = await bulk({ action: "move", ids, folderId: moveFolderId || null });
    if (!result) return;
    toast.success(`${formatCount(result.count)} فایل منتقل شد`);
    setMoveOpen(false);
    setSelected([]);
    loadFolders();
    loadFirstPage();
  };

  const deleteSelected = async () => {
    const ids = selected.map((s) => s.id);
    const result = await bulk({ action: "delete", ids });
    if (!result) return;
    toast.success(`${formatCount(result.count)} فایل حذف شد`);
    setBulkDeleteOpen(false);
    removeItems(ids);
  };

  const copyLinks = async (list: MediaItem[]) => {
    const ok = await copyText(list.map((i) => absoluteUrl(i.url)).join("\n"));
    if (ok) toast.success(list.length > 1 ? `${formatCount(list.length)} لینک کپی شد` : "لینک کپی شد");
    else toast.error("کپی انجام نشد");
  };

  /* -------------------------------- Folders -------------------------------- */
  const createFolder = async () => {
    const name = folderName.trim();
    if (!name) {
      toast.error("نام پوشه را وارد کنید");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/admin/media/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success("پوشه ایجاد شد");
        setNewFolderOpen(false);
        setFolderName("");
        await loadFolders();
        setFolderId(json.data.id);
      } else toast.error(json.message || "خطا در ایجاد پوشه");
    } catch {
      toast.error("خطای شبکه");
    } finally {
      setBusy(false);
    }
  };

  const renameFolder = async () => {
    if (!renameTarget) return;
    const name = folderName.trim();
    if (!name) {
      toast.error("نام پوشه را وارد کنید");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/media/folders/${renameTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success("نام پوشه تغییر کرد");
        setRenameTarget(null);
        loadFolders();
      } else toast.error(json.message || "خطا در تغییر نام");
    } catch {
      toast.error("خطای شبکه");
    } finally {
      setBusy(false);
    }
  };

  const deleteFolder = async () => {
    if (!deleteFolderTarget) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/media/folders/${deleteFolderTarget.id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.success) {
        toast.success("پوشه حذف شد");
        if (folderId === deleteFolderTarget.id) setFolderId("");
        loadFolders();
      } else toast.error(json.message || "خطا در حذف پوشه");
      setDeleteFolderTarget(null);
    } catch {
      toast.error("خطای شبکه");
    } finally {
      setBusy(false);
    }
  };

  /* -------------------------------- Render --------------------------------- */
  const activeFilters =
    (debouncedSearch ? 1 : 0) + (statusFilter ? 1 : 0) + (accept === "all" && typeFilter !== "all" ? 1 : 0);
  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setStatusFilter("");
    if (accept === "all") setTypeFilter("all");
  };

  const currentFolderLabel =
    folderId === "" ? "همه فایل‌ها" : folderId === "none" ? "بدون پوشه" : folders.find((f) => f.id === folderId)?.name ?? "پوشه";

  const gridCols =
    density === "compact"
      ? isPicker
        ? "grid-cols-3 sm:grid-cols-5 lg:grid-cols-7"
        : "grid-cols-3 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8"
      : isPicker
        ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
        : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6";

  const folderButton = (id: string, label: string, count: number | null, icon: React.ReactNode, folder?: MediaFolder) => {
    const active = folderId === id;
    return (
      <div
        key={id || "all"}
        className={cn(
          "group flex items-center rounded-lg transition-colors",
          active ? "bg-primary text-primary-foreground shadow-soft" : "text-text-secondary hover:bg-surface-secondary"
        )}
      >
        <button type="button" onClick={() => setFolderId(id)} className="flex min-w-0 flex-1 items-center gap-2 px-2.5 py-2 text-sm">
          {icon}
          <span className="truncate">{label}</span>
          {count !== null ? (
            <span className={cn("ms-auto rounded-full px-1.5 text-[11px] tabular-nums", active ? "bg-white/20" : "bg-surface-secondary text-text-muted")}>
              {formatCount(count)}
            </span>
          ) : null}
        </button>
        {folder && !isPicker ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn("me-1 rounded p-1 opacity-0 transition-opacity focus:opacity-100 group-hover:opacity-100", active ? "hover:bg-white/15" : "hover:bg-black/5")}
                aria-label={`گزینه‌های پوشه ${folder.name}`}
              >
                <MoreVertical className="size-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => { setRenameTarget(folder); setFolderName(folder.name); }}>
                <Pencil className="size-4" /> تغییر نام
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onSelect={() => setDeleteFolderTarget(folder)}>
                <Trash2 className="size-4" /> حذف پوشه
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
    );
  };

  const totalInFolders = folders.reduce((s, f) => s + f.count, 0);

  return (
    <div
      className={cn("relative flex min-h-0 flex-col gap-4", isPicker ? "h-full" : "", className)}
      onDragEnter={onDragEnter}
      onDragOver={(e) => hasFiles(e) && e.preventDefault()}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <input
        ref={fileInput}
        type="file"
        multiple
        accept={FILE_ACCEPT[accept]}
        className="hidden"
        onChange={(e) => {
          startUpload(e.target.files);
          e.target.value = "";
        }}
      />

      <div className={cn("grid min-h-0 flex-1 gap-4", isPicker ? "grid-rows-[minmax(0,1fr)] md:grid-cols-[200px_minmax(0,1fr)]" : "lg:grid-cols-[240px_minmax(0,1fr)]")}>
        {/* ----------------------------- Folder sidebar ---------------------------- */}
        <aside
          className={cn(
            "flex-col gap-3 rounded-2xl border border-border bg-surface p-3 shadow-soft",
            isPicker ? "hidden overflow-y-auto md:flex" : "hidden lg:flex lg:self-start lg:sticky lg:top-20"
          )}
        >
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="flex items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-sm font-medium text-primary-foreground shadow-soft transition-colors hover:bg-primary-hover"
          >
            <Upload className="size-4" />
            آپلود فایل
          </button>
          <div className="flex items-center justify-between px-1 pt-1">
            <span className="text-xs font-semibold text-text-muted">پوشه‌ها</span>
            <button
              type="button"
              onClick={() => { setNewFolderOpen(true); setFolderName(""); }}
              className="rounded-md p-1 text-text-muted hover:bg-surface-secondary hover:text-primary"
              aria-label="پوشه جدید"
              title="پوشه جدید"
            >
              <FolderPlus className="size-4" />
            </button>
          </div>
          <nav className="space-y-0.5" aria-label="پوشه‌های رسانه">
            {folderButton("", "همه فایل‌ها", null, <FolderOpen className="size-4 shrink-0" />)}
            {folderButton("none", "بدون پوشه", null, <Folder className="size-4 shrink-0" />)}
            {folders.length > 0 ? <div className="my-2 border-t border-border" /> : null}
            {folders.map((f) => folderButton(f.id, f.name, f.count, <Folder className="size-4 shrink-0" />, f))}
          </nav>
          {folders.length > 0 ? (
            <p className="px-1 text-[11px] text-text-muted">{formatCount(totalInFolders)} فایل در {formatCount(folders.length)} پوشه</p>
          ) : (
            <p className="px-1 text-[11px] leading-5 text-text-muted">با ساختن پوشه، فایل‌ها را دسته‌بندی کنید (مثلاً «محصولات»، «بنرها»).</p>
          )}
        </aside>

        {/* ------------------------------- Main area ------------------------------- */}
        <div className="flex min-h-0 min-w-0 flex-col gap-3">
          {/* Toolbar */}
          <div className="rounded-2xl border border-border bg-surface p-3 shadow-soft">
            <div className="flex flex-wrap items-center gap-2">
              {/* Mobile folder picker */}
              <select
                value={folderId}
                onChange={(e) => setFolderId(e.target.value)}
                className={cn(controlClass, isPicker ? "md:hidden" : "lg:hidden", "max-w-40")}
                aria-label="پوشه"
              >
                <option value="">همه فایل‌ها</option>
                <option value="none">بدون پوشه</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>

              <div className="relative min-w-48 flex-1">
                <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" aria-hidden />
                <input
                  ref={searchInput}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={isPicker ? "جستجوی نام فایل…" : "جستجوی نام یا متن جایگزین…  ( / )"}
                  className={cn(controlClass, "w-full ps-9 pe-8")}
                  aria-label="جستجو"
                />
                {search ? (
                  <button type="button" onClick={() => setSearch("")} className="absolute end-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-text-muted hover:text-text" aria-label="پاک کردن جستجو">
                    <X className="size-3.5" />
                  </button>
                ) : null}
              </div>

              {accept === "all" ? (
                <div className="flex h-9 items-center rounded-lg border border-border bg-background p-0.5" role="radiogroup" aria-label="نوع فایل">
                  {([["all", "همه"], ["image", "تصویر"], ["video", "ویدئو"]] as const).map(([v, l]) => (
                    <button
                      key={v}
                      type="button"
                      role="radio"
                      aria-checked={typeFilter === v}
                      onClick={() => setTypeFilter(v)}
                      className={cn(
                        "h-full rounded-md px-3 text-xs font-medium transition-colors",
                        typeFilter === v ? "bg-surface text-primary shadow-soft" : "text-text-muted hover:text-text"
                      )}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              ) : null}

              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as MediaStatusFilter)} className={controlClass} aria-label="وضعیت بهینه‌سازی">
                {MEDIA_STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>

              <select value={sort} onChange={(e) => setSort(e.target.value as MediaSort)} className={controlClass} aria-label="مرتب‌سازی">
                {MEDIA_SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>

              <div className="flex h-9 items-center rounded-lg border border-border bg-background p-0.5" role="radiogroup" aria-label="نمایش">
                <button type="button" role="radio" aria-checked={view === "grid" && density === "comfortable"} onClick={() => { changeView("grid"); changeDensity("comfortable"); }} className={cn("flex h-full items-center rounded-md px-2 transition-colors", view === "grid" && density === "comfortable" ? "bg-surface text-primary shadow-soft" : "text-text-muted hover:text-text")} title="شبکه بزرگ" aria-label="شبکه بزرگ">
                  <LayoutGrid className="size-4" />
                </button>
                <button type="button" role="radio" aria-checked={view === "grid" && density === "compact"} onClick={() => { changeView("grid"); changeDensity("compact"); }} className={cn("flex h-full items-center rounded-md px-2 transition-colors", view === "grid" && density === "compact" ? "bg-surface text-primary shadow-soft" : "text-text-muted hover:text-text")} title="شبکه فشرده" aria-label="شبکه فشرده">
                  <Rows3 className="size-4" />
                </button>
                <button type="button" role="radio" aria-checked={view === "list"} onClick={() => changeView("list")} className={cn("flex h-full items-center rounded-md px-2 transition-colors", view === "list" ? "bg-surface text-primary shadow-soft" : "text-text-muted hover:text-text")} title="فهرست" aria-label="فهرست">
                  <List className="size-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className={cn(
                  "inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover",
                  !isPicker && "lg:hidden"
                )}
              >
                <Upload className="size-4" />
                آپلود
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-text-muted">
              {(multiple || !isPicker) && items.length > 0 ? (
                <button type="button" onClick={selectAllLoaded} className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 hover:bg-surface-secondary hover:text-text">
                  <CheckSquare className="size-3.5" />
                  {allLoadedSelected ? "لغو انتخاب همه" : "انتخاب همه"}
                </button>
              ) : null}
              <span>
                {currentFolderLabel} · {loading ? "…" : `${formatCount(meta.total)} فایل`}
              </span>
              {activeFilters > 0 ? (
                <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1 rounded-full bg-gold-light/40 px-2 py-0.5 text-primary hover:bg-gold-light/60">
                  <X className="size-3" />
                  پاک کردن {formatCount(activeFilters)} فیلتر
                </button>
              ) : null}
              {!isPicker ? (
                <span className="ms-auto hidden items-center gap-1 md:inline-flex">
                  <Clipboard className="size-3" />
                  فایل‌ها را بکشید و رها کنید یا با Ctrl+V بچسبانید
                </span>
              ) : null}
            </div>
          </div>

          {/* Bulk action bar */}
          {selectionMode ? (
            <div className="sticky top-16 z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-gold-dark/30 bg-surface/95 p-2.5 shadow-soft-lg backdrop-blur">
              <span className="flex items-center gap-2 ps-1 text-sm font-semibold text-text">
                <span className="flex size-6 items-center justify-center rounded-full bg-primary text-[11px] text-primary-foreground tabular-nums">
                  {formatCount(selected.length)}
                </span>
                مورد انتخاب شده
                <span className="text-xs font-normal text-text-muted">({formatBytes(selected.reduce((s, i) => s + i.size, 0))})</span>
              </span>
              <div className="ms-auto flex flex-wrap items-center gap-1.5">
                <BulkButton icon={ArrowRightToLine} label="انتقال" onClick={() => { setMoveFolderId(""); setMoveOpen(true); }} />
                <BulkButton icon={Sparkles} label="بهینه‌سازی" onClick={() => optimize(selected.map((s) => s.id))} disabled={busy} />
                <BulkButton icon={Link2} label="کپی لینک‌ها" onClick={() => copyLinks(selected)} />
                <BulkButton icon={Trash2} label="حذف" danger onClick={() => setBulkDeleteOpen(true)} />
                <button type="button" onClick={() => setSelected([])} className="rounded-lg p-2 text-text-muted hover:bg-surface-secondary" aria-label="لغو انتخاب" title="لغو انتخاب (Esc)">
                  <X className="size-4" />
                </button>
              </div>
            </div>
          ) : null}

          {/* Inline upload panel inside the picker */}
          {isPicker && uploads.jobs.length > 0 ? (
            <UploadTray
              variant="inline"
              jobs={uploads.jobs}
              summary={uploads.summary}
              onCancel={uploads.cancel}
              onCancelAll={uploads.cancelAll}
              onRetry={uploads.retry}
              onClear={uploads.clearFinished}
            />
          ) : null}

          {/* Content */}
          <div className={cn("min-h-0", isPicker && "flex-1 overflow-y-auto pe-1")}>
            {loading ? (
              <div className={cn("grid gap-3", view === "list" ? "grid-cols-1" : gridCols)}>
                {Array.from({ length: view === "list" ? 8 : 12 }).map((_, i) => (
                  <div key={i} className={cn("animate-pulse rounded-xl bg-surface-secondary", view === "list" ? "h-16" : "aspect-square")} />
                ))}
              </div>
            ) : items.length === 0 ? (
              <EmptyState filtered={activeFilters > 0 || folderId !== ""} onUpload={() => fileInput.current?.click()} onClear={clearFilters} />
            ) : view === "grid" ? (
              <ul className={cn("grid gap-3", gridCols)}>
                {items.map((item, index) => {
                  const isSel = selectedIds.has(item.id);
                  const disabled = !isAllowedType(item.type, accept);
                  const order = isPicker && multiple && isSel ? selected.findIndex((s) => s.id === item.id) + 1 : 0;
                  const saved = savedPercent(item);
                  return (
                    <li key={item.id}>
                      <div
                        role="button"
                        tabIndex={disabled ? -1 : 0}
                        aria-pressed={isSel}
                        aria-disabled={disabled}
                        aria-label={item.originalName}
                        onClick={(e) => !disabled && handleCardClick(item, index, e)}
                        onDoubleClick={() => isPicker && !disabled && onQuickPick?.(item)}
                        onKeyDown={(e) => {
                          if (disabled) return;
                          if (e.key === "Enter") {
                            if (isPicker) toggle(item, index);
                            else setDetails(item);
                          }
                          if (e.key === " ") {
                            e.preventDefault();
                            toggle(item, index, e.shiftKey);
                          }
                        }}
                        className={cn(
                          "group relative aspect-square cursor-pointer select-none overflow-hidden rounded-xl border-2 bg-surface outline-none transition-all focus-visible:ring-2 focus-visible:ring-primary/40",
                          isSel ? "border-primary shadow-gold ring-2 ring-primary/20" : "border-transparent shadow-soft hover:border-gold-dark/60",
                          disabled && "cursor-not-allowed opacity-40"
                        )}
                      >
                        <MediaThumb item={item} className="transition-transform duration-500 group-hover:scale-[1.04]" />

                        {/* select checkbox */}
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!disabled) toggle(item, index, e.shiftKey);
                          }}
                          className={cn(
                            "absolute start-2 top-2 flex size-6 items-center justify-center rounded-full border-2 text-[11px] font-bold transition-all",
                            isSel
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-white/90 bg-black/25 text-white opacity-0 backdrop-blur-sm group-hover:opacity-100",
                            (selectionMode || isPicker) && "opacity-100"
                          )}
                          aria-label={isSel ? "لغو انتخاب" : "انتخاب"}
                        >
                          {isSel ? order > 0 ? formatCount(order) : <Check className="size-3.5" /> : null}
                        </button>

                        {/* badges */}
                        <div className="absolute end-2 top-2 flex flex-col items-end gap-1">
                          <span className="rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                            {fileExtension(item)} · {formatBytes(item.size)}
                          </span>
                          {saved !== null && density === "comfortable" ? (
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-success px-1.5 py-0.5 text-[10px] font-bold text-white" title={`کاهش حجم از ${formatBytes(item.originalSize)}`}>
                              <Sparkles className="size-2.5" />
                              {formatCount(saved)}٪−
                            </span>
                          ) : null}
                        </div>

                        {/* footer */}
                        {density === "comfortable" ? (
                          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-2.5 pb-2 pt-8">
                            <p className="truncate text-xs font-medium text-white">{item.originalName}</p>
                            <p className="truncate text-[10px] text-white/70">
                              {item.width ? `${formatCount(item.width)}×${formatCount(item.height ?? 0)} · ` : ""}
                              {formatMediaDate(item.createdAt)}
                            </p>
                          </div>
                        ) : null}

                        {/* quick actions */}
                        <div className="absolute bottom-2 end-2 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                          <IconAction label="جزئیات" onClick={() => setDetails(item)}><Info className="size-3.5" /></IconAction>
                          {!isPicker ? (
                            <IconAction label="کپی لینک" onClick={() => copyLinks([item])}><Link2 className="size-3.5" /></IconAction>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-soft">
                <div className="hidden grid-cols-[32px_56px_minmax(0,1fr)_110px_120px_110px_110px_40px] items-center gap-3 border-b border-border bg-background px-3 py-2 text-[11px] font-semibold text-text-muted md:grid">
                  <span />
                  <span />
                  <span>نام فایل</span>
                  <span>ابعاد</span>
                  <span>حجم</span>
                  <span>پوشه</span>
                  <span>تاریخ</span>
                  <span />
                </div>
                <ul className="divide-y divide-border">
                  {items.map((item, index) => {
                    const isSel = selectedIds.has(item.id);
                    const disabled = !isAllowedType(item.type, accept);
                    const saved = savedPercent(item);
                    return (
                      <li
                        key={item.id}
                        onClick={(e) => !disabled && handleCardClick(item, index, e)}
                        onDoubleClick={() => isPicker && !disabled && onQuickPick?.(item)}
                        className={cn(
                          "grid cursor-pointer grid-cols-[32px_56px_minmax(0,1fr)_40px] items-center gap-3 px-3 py-2 transition-colors md:grid-cols-[32px_56px_minmax(0,1fr)_110px_120px_110px_110px_40px]",
                          isSel ? "bg-gold-light/25" : "hover:bg-background",
                          disabled && "cursor-not-allowed opacity-40"
                        )}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!disabled) toggle(item, index, e.shiftKey);
                          }}
                          className={cn(
                            "flex size-5 items-center justify-center rounded-md border-2 transition-colors",
                            isSel ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary"
                          )}
                          aria-label={isSel ? "لغو انتخاب" : "انتخاب"}
                          aria-pressed={isSel}
                        >
                          {isSel ? <Check className="size-3" /> : null}
                        </button>
                        <div className="size-12 overflow-hidden rounded-lg border border-border">
                          <MediaThumb item={item} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-text">{item.originalName}</p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-text-muted">
                            <span className="rounded bg-surface-secondary px-1 font-mono">{fileExtension(item)}</span>
                            {isProcessing(item) ? (
                              <span className="inline-flex items-center gap-1 text-info"><Loader2 className="size-3 animate-spin" />در حال بهینه‌سازی</span>
                            ) : item.status === "failed" ? (
                              <span className="text-destructive">بهینه‌سازی ناموفق</span>
                            ) : item.alt ? (
                              <span className="truncate">{item.alt}</span>
                            ) : null}
                          </p>
                        </div>
                        <span className="hidden text-xs tabular-nums text-text-secondary md:block">
                          {item.width ? `${formatCount(item.width)}×${formatCount(item.height ?? 0)}` : "—"}
                        </span>
                        <span className="hidden text-xs text-text-secondary md:block">
                          {formatBytes(item.size)}
                          {saved !== null ? <span className="ms-1 font-semibold text-success">{formatCount(saved)}٪−</span> : null}
                        </span>
                        <span className="hidden truncate text-xs text-text-secondary md:block">
                          {item.folderName ?? folders.find((f) => f.id === item.folderId)?.name ?? "—"}
                        </span>
                        <span className="hidden text-xs text-text-secondary md:block">{formatMediaDate(item.createdAt)}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDetails(item);
                          }}
                          className="rounded-md p-1.5 text-text-muted hover:bg-surface-secondary hover:text-primary"
                          aria-label="جزئیات"
                        >
                          <Info className="size-4" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <div ref={sentinel} className="h-4" />
            {loadingMore ? (
              <div className="flex justify-center py-4">
                <Loader2 className="size-5 animate-spin text-text-muted" />
              </div>
            ) : meta.page < meta.totalPages && !loading ? (
              <div className="flex justify-center py-3">
                <button type="button" onClick={loadMore} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-1.5 text-xs text-text-secondary hover:border-primary hover:text-primary">
                  <ChevronDown className="size-3.5" />
                  نمایش بیشتر ({formatCount(meta.total - items.length)} فایل دیگر)
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Drop overlay */}
      {dragging ? (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center rounded-2xl border-2 border-dashed border-primary bg-surface/85 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-gold">
              <UploadCloud className="size-8 motion-safe:animate-bounce" />
            </span>
            <p className="text-base font-bold text-text">فایل‌ها را اینجا رها کنید</p>
            <p className="text-xs text-text-muted">
              آپلود در «{uploadFolderId ? currentFolderLabel : "بدون پوشه"}» — تصاویر به‌صورت خودکار فشرده و WebP می‌شوند
            </p>
          </div>
        </div>
      ) : null}

      {/* Floating upload tray on the media page */}
      {!isPicker ? (
        <UploadTray
          jobs={uploads.jobs}
          summary={uploads.summary}
          onCancel={uploads.cancel}
          onCancelAll={uploads.cancelAll}
          onRetry={uploads.retry}
          onClear={uploads.clearFinished}
        />
      ) : null}

      <MediaDetailsPanel
        item={details}
        folders={folders}
        onClose={() => setDetails(null)}
        onUpdated={replaceItem}
        onDeleted={(id) => removeItems([id])}
        onOptimize={optimize}
      />

      {/* New / rename folder */}
      <Dialog
        open={newFolderOpen || !!renameTarget}
        onOpenChange={(open) => {
          if (!open) {
            setNewFolderOpen(false);
            setRenameTarget(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{renameTarget ? "تغییر نام پوشه" : "پوشه جدید"}</DialogTitle>
            <DialogDescription>{renameTarget ? `نام جدید برای «${renameTarget.name}»` : "یک نام کوتاه و گویا انتخاب کنید."}</DialogDescription>
          </DialogHeader>
          <input
            autoFocus
            value={folderName}
            onChange={(e) => setFolderName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              if (renameTarget) renameFolder();
              else createFolder();
            }}
            placeholder="مثلاً: محصولات زمستانه"
            className={cn(controlClass, "w-full")}
          />
          <DialogFooter>
            <button type="button" onClick={() => { setNewFolderOpen(false); setRenameTarget(null); }} className="rounded-lg border border-border px-4 py-2 text-sm text-text-secondary hover:bg-surface-secondary">
              انصراف
            </button>
            <button type="button" disabled={busy} onClick={renameTarget ? renameFolder : createFolder} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-60">
              {busy ? <Loader2 className="size-4 animate-spin" /> : null}
              {renameTarget ? "ذخیره" : "ایجاد پوشه"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete folder */}
      <ConfirmDialog
        open={!!deleteFolderTarget}
        title="حذف پوشه"
        message={
          deleteFolderTarget && deleteFolderTarget.count > 0
            ? `پوشه «${deleteFolderTarget.name}» ${formatCount(deleteFolderTarget.count)} فایل دارد. ابتدا فایل‌ها را منتقل یا حذف کنید.`
            : `پوشه «${deleteFolderTarget?.name ?? ""}» حذف شود؟`
        }
        confirmLabel="حذف پوشه"
        disabled={!!deleteFolderTarget && deleteFolderTarget.count > 0}
        busy={busy}
        onCancel={() => setDeleteFolderTarget(null)}
        onConfirm={deleteFolder}
      />

      {/* Bulk delete */}
      <ConfirmDialog
        open={bulkDeleteOpen}
        title={`حذف ${formatCount(selected.length)} فایل`}
        message="فایل‌های انتخاب‌شده برای همیشه حذف می‌شوند. اگر در محصول یا بنری استفاده شده باشند، تصویرشان نمایش داده نمی‌شود."
        confirmLabel="حذف برای همیشه"
        busy={busy}
        onCancel={() => setBulkDeleteOpen(false)}
        onConfirm={deleteSelected}
      />

      {/* Move */}
      <Dialog open={moveOpen} onOpenChange={setMoveOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>انتقال {formatCount(selected.length)} فایل</DialogTitle>
            <DialogDescription>پوشه مقصد را انتخاب کنید.</DialogDescription>
          </DialogHeader>
          <div className="max-h-64 space-y-1 overflow-y-auto">
            {[{ id: "", name: "بدون پوشه" }, ...folders].map((f) => (
              <button
                key={f.id || "none"}
                type="button"
                onClick={() => setMoveFolderId(f.id)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors",
                  moveFolderId === f.id ? "border-primary bg-gold-light/25 text-primary" : "border-border text-text-secondary hover:border-primary/50"
                )}
              >
                <Folder className="size-4" />
                {f.name}
                {moveFolderId === f.id ? <Check className="ms-auto size-4" /> : null}
              </button>
            ))}
          </div>
          <DialogFooter>
            <button type="button" onClick={() => setMoveOpen(false)} className="rounded-lg border border-border px-4 py-2 text-sm text-text-secondary hover:bg-surface-secondary">
              انصراف
            </button>
            <button type="button" disabled={busy} onClick={moveSelected} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-60">
              {busy ? <Loader2 className="size-4 animate-spin" /> : <ArrowRightToLine className="size-4" />}
              انتقال
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function BulkButton({
  icon: Icon,
  label,
  onClick,
  danger,
  disabled,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50",
        danger
          ? "border-destructive/30 text-destructive hover:bg-destructive-light"
          : "border-border bg-surface text-text-secondary hover:border-primary hover:text-primary"
      )}
    >
      <Icon className="size-3.5" />
      {label}
    </button>
  );
}

function IconAction({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="flex size-7 items-center justify-center rounded-full bg-white/90 text-neutral-800 shadow transition-colors hover:bg-white"
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  );
}

function EmptyState({ filtered, onUpload, onClear }: { filtered: boolean; onUpload: () => void; onClear: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-border bg-surface px-6 py-16 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-surface-secondary text-gold-dark">
        <Images className="size-8" />
      </span>
      <div>
        <p className="text-base font-bold text-text">{filtered ? "فایلی با این مشخصات پیدا نشد" : "هنوز فایلی آپلود نشده"}</p>
        <p className="mt-1 text-sm text-text-muted">
          {filtered ? "فیلترها یا پوشه را تغییر دهید." : "فایل‌ها را بکشید و اینجا رها کنید یا روی دکمه زیر بزنید."}
        </p>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={onUpload} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
          <Upload className="size-4" />
          آپلود فایل
        </button>
        {filtered ? (
          <button type="button" onClick={onClear} className="rounded-lg border border-border px-4 py-2 text-sm text-text-secondary hover:bg-surface-secondary">
            پاک کردن فیلترها
          </button>
        ) : null}
      </div>
    </div>
  );
}

function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  busy,
  disabled,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  busy?: boolean;
  disabled?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <span className="mb-1 flex size-11 items-center justify-center rounded-full bg-destructive-light text-destructive">
            <Trash2 className="size-5" />
          </span>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="leading-6">{message}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <button type="button" onClick={onCancel} className="rounded-lg border border-border px-4 py-2 text-sm text-text-secondary hover:bg-surface-secondary">
            انصراف
          </button>
          {!disabled ? (
            <button type="button" disabled={busy} onClick={onConfirm} className="inline-flex items-center gap-2 rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-white hover:bg-destructive/90 disabled:opacity-60">
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
              {confirmLabel}
            </button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
