"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

const subscribe = () => () => {};

/**
 * Dims the page beneath the sticky header while a header popover (search
 * suggestions, mega menu) is open. Portaled to <body> so it is never
 * trapped inside the header's blur/stacking context; z-30 keeps it under
 * the header (z-40).
 */
export function PageScrim({
  open,
  onClick,
}: {
  open: boolean;
  onClick?: () => void;
}) {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  if (!mounted) return null;

  return createPortal(
    <div
      aria-hidden
      onClick={onClick}
      className={cn(
        "fixed inset-0 z-30 bg-[#1f0f04]/30 backdrop-blur-[2px] transition-opacity duration-300",
        open ? "opacity-100" : "pointer-events-none opacity-0"
      )}
    />,
    document.body
  );
}
