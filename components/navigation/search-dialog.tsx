"use client";

import { useEffect, useId, useRef } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { ArrowRight, Loader2, Search, X } from "lucide-react";

import {
  SearchPanel,
  useSearchController,
} from "@/components/navigation/search/search-core";
import { cn } from "@/lib/utils";

type SearchDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * Full-screen search for mobile and tablet (< lg). Shares the suggestion
 * engine and keyboard model with the desktop inline search.
 */
export function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const ctl = useSearchController({
    idPrefix: `m${id}`,
    onNavigate: () => onOpenChange(false),
    limit: 8,
  });
  const { refreshRecents, setQuery } = ctl;

  // Fresh state every time the dialog opens.
  useEffect(() => {
    if (!open) return;
    setQuery("");
    refreshRecents();
  }, [open, refreshRecents, setQuery]);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#1f0f04]/40 backdrop-blur-sm data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            inputRef.current?.focus();
          }}
          className={cn(
            "fixed inset-0 z-50 flex flex-col bg-background outline-none",
            "sm:inset-x-6 sm:top-6 sm:bottom-auto sm:mx-auto sm:max-h-[85dvh] sm:max-w-2xl sm:rounded-3xl sm:border sm:border-border sm:shadow-soft-lg",
            "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-4 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 duration-200"
          )}
        >
          <DialogPrimitive.Title className="sr-only">جستجو در فروشگاه</DialogPrimitive.Title>

          {/* Search bar */}
          <div className="flex items-center gap-2 border-b border-border bg-surface px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:rounded-t-3xl">
            <DialogPrimitive.Close
              aria-label="بستن جستجو"
              className="flex size-10 shrink-0 items-center justify-center rounded-xl text-text-secondary transition-colors hover:bg-surface-secondary hover:text-text"
            >
              <ArrowRight className="size-5" />
            </DialogPrimitive.Close>

            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                ctl.submit();
              }}
              className="relative flex h-11 flex-1 items-center rounded-2xl border border-gold-dark/50 bg-background shadow-[0_0_0_3px_rgb(215_172_118/0.15)]"
            >
              <Search aria-hidden className="pointer-events-none absolute start-3.5 size-[18px] text-gold-dark" />
              <input
                ref={inputRef}
                type="search"
                value={ctl.query}
                onChange={(e) => ctl.setQuery(e.target.value)}
                onKeyDown={ctl.onKeyDown}
                role="combobox"
                aria-expanded
                aria-controls={ctl.listboxId}
                aria-activedescendant={ctl.activeId}
                aria-autocomplete="list"
                aria-label="جستجو در فروشگاه"
                placeholder="جستجوی محصول، برند، دسته‌بندی…"
                autoComplete="off"
                enterKeyHint="search"
                spellCheck={false}
                className="h-full w-full bg-transparent ps-10 pe-10 text-[15px] text-text outline-none placeholder:text-text-muted [&::-webkit-search-cancel-button]:hidden"
              />
              <span className="absolute end-1.5 flex items-center">
                {ctl.search.loading ? (
                  <Loader2 aria-hidden className="me-1.5 size-4 animate-spin text-gold-dark" />
                ) : ctl.query ? (
                  <button
                    type="button"
                    onClick={() => {
                      ctl.setQuery("");
                      inputRef.current?.focus();
                    }}
                    aria-label="پاک کردن متن جستجو"
                    className="flex size-8 items-center justify-center rounded-lg text-text-muted hover:bg-surface-secondary hover:text-text"
                  >
                    <X className="size-4" />
                  </button>
                ) : null}
              </span>
            </form>
          </div>

          {/* Results */}
          <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <SearchPanel ctl={ctl} compact />
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
