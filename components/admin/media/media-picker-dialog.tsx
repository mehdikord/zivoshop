"use client";

import { useCallback, useState } from "react";
import { Check, ImagePlus, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { formatCount, isProcessing, type MediaAcceptType, type MediaItem } from "./media-helpers";
import { MediaLibrary } from "./media-library";
import { MediaThumb } from "./media-thumb";

interface MediaPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (items: MediaItem[]) => void;
  multiple?: boolean;
  accept?: MediaAcceptType;
  title?: string;
  /** Label of the confirm button (defaults to «افزودن»/«انتخاب»). */
  confirmLabel?: string;
}

/**
 * Select one or many files from the media library — or upload new ones right
 * here (they are auto-selected and optimized in the background).
 */
export function MediaPickerDialog({
  open,
  onOpenChange,
  onSelect,
  multiple = false,
  accept = "all",
  title = "انتخاب از رسانه",
  confirmLabel,
}: MediaPickerDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex h-[92vh] max-w-[calc(100%-1rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-6xl"
      >
        {/* Mounting only while open resets selection and filters every time. */}
        {open ? (
          <PickerBody
            title={title}
            accept={accept}
            multiple={multiple}
            confirmLabel={confirmLabel}
            onCancel={() => onOpenChange(false)}
            onConfirm={(items) => {
              onSelect(items);
              onOpenChange(false);
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function PickerBody({
  title,
  accept,
  multiple,
  confirmLabel,
  onCancel,
  onConfirm,
}: {
  title: string;
  accept: MediaAcceptType;
  multiple: boolean;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: (items: MediaItem[]) => void;
}) {
  const [selected, setSelected] = useState<MediaItem[]>([]);
  const handleSelection = useCallback((items: MediaItem[]) => setSelected(items), []);
  const processing = selected.filter(isProcessing).length;

  return (
    <>
      <header className="flex items-center gap-3 border-b border-border bg-surface px-5 py-3.5">
        <span className="flex size-9 items-center justify-center rounded-xl bg-surface-secondary text-primary">
          <ImagePlus className="size-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <DialogTitle className="text-base">{title}</DialogTitle>
          <DialogDescription className="text-xs">
            {multiple ? "چند فایل را انتخاب کنید یا فایل جدید آپلود کنید؛ ترتیب انتخاب حفظ می‌شود." : "یک فایل را انتخاب کنید یا فایل جدید آپلود کنید. دوبار کلیک = انتخاب سریع."}
          </DialogDescription>
        </div>
        <button type="button" onClick={onCancel} className="rounded-lg p-2 text-text-muted hover:bg-surface-secondary hover:text-text" aria-label="بستن">
          <X className="size-5" />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-hidden bg-background p-3 sm:p-4">
        <MediaLibrary
          variant="picker"
          accept={accept}
          multiple={multiple}
          onSelectionChange={handleSelection}
          onQuickPick={(item) => onConfirm(multiple ? [...selected.filter((s) => s.id !== item.id), item] : [item])}
        />
      </div>

      <footer className="flex flex-col gap-3 border-t border-border bg-surface px-5 py-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {selected.length > 0 ? (
            <>
              <ul className="flex min-w-0 items-center gap-1.5 overflow-x-auto py-1">
                {selected.slice(0, 12).map((item) => (
                  <li key={item.id} className="relative size-10 shrink-0 overflow-hidden rounded-lg border-2 border-primary/60">
                    <MediaThumb item={item} showStatus={false} />
                  </li>
                ))}
                {selected.length > 12 ? (
                  <li className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-secondary text-xs text-text-secondary">
                    +{formatCount(selected.length - 12)}
                  </li>
                ) : null}
              </ul>
              <div className="shrink-0 text-xs">
                <p className="font-semibold text-text">{formatCount(selected.length)} مورد انتخاب شد</p>
                {processing > 0 ? (
                  <p className="text-text-muted">{formatCount(processing)} مورد هنوز در حال بهینه‌سازی است (مشکلی نیست)</p>
                ) : null}
              </div>
            </>
          ) : (
            <p className="text-sm text-text-muted">برای انتخاب روی فایل کلیک کنید.</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onCancel} className="rounded-lg border border-border px-4 py-2 text-sm text-text-secondary hover:bg-surface-secondary">
            انصراف
          </button>
          <button
            type="button"
            onClick={() => onConfirm(selected)}
            disabled={selected.length === 0}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-medium text-primary-foreground shadow-soft transition-colors hover:bg-primary-hover",
              "disabled:cursor-not-allowed disabled:opacity-50"
            )}
          >
            <Check className="size-4" />
            {confirmLabel ?? (multiple ? `افزودن${selected.length ? ` ${formatCount(selected.length)} مورد` : ""}` : "انتخاب")}
          </button>
        </div>
      </footer>
    </>
  );
}
