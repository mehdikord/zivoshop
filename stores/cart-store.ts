"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { optionsKey } from "@/lib/attributes";
import type { CartItem, SelectedOption } from "@/types";

/**
 * Composite key for a cart line: one line per (product × chosen options).
 */
export function cartItemKey(item: Pick<CartItem, "productId" | "options">): string {
  return `${item.productId}__${optionsKey(item.options)}`;
}

/** Carts saved before dynamic attributes stored a fixed size / color pair. */
function migrateLegacyItem(raw: Record<string, unknown>): CartItem {
  if (Array.isArray(raw.options)) return raw as unknown as CartItem;
  const options: SelectedOption[] = [];
  const size = typeof raw.size === "string" ? raw.size : "";
  const color = typeof raw.color === "string" ? raw.color : "";
  if (size && size !== "-Free") options.push({ name: "سایز", value: size });
  if (color && color !== "—") options.push({ name: "رنگ", value: color });
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { size: _s, color: _c, ...rest } = raw;
  return { ...(rest as unknown as CartItem), options };
}

type CartState = {
  items: CartItem[];
  isDrawerOpen: boolean;
  /** Timestamp of the last add — used to trigger a subtle badge pulse. */
  lastAddedAt: number | null;
  addItem: (item: CartItem) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  setDrawerOpen: (open: boolean) => void;
};

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      isDrawerOpen: false,
      lastAddedAt: null,

      addItem: (item) =>
        set((state) => {
          const key = cartItemKey(item);
          const existing = state.items.find((i) => cartItemKey(i) === key);
          const items = existing
            ? state.items.map((i) =>
                cartItemKey(i) === key
                  ? { ...i, quantity: Math.min(i.quantity + item.quantity, i.stock) }
                  : i,
              )
            : [...state.items, item];
          return { items, lastAddedAt: Date.now() };
        }),

      updateQuantity: (key, quantity) =>
        set((state) => ({
          items: state.items
            .map((item) => {
              if (cartItemKey(item) !== key) return item;
              const next = Math.max(1, Math.min(quantity, item.stock));
              return { ...item, quantity: next };
            })
            .filter((item) => item.quantity > 0),
        })),

      removeItem: (key) =>
        set((state) => ({
          items: state.items.filter((item) => cartItemKey(item) !== key),
        })),

      clearCart: () => set({ items: [] }),
      setDrawerOpen: (open) => set({ isDrawerOpen: open }),
    }),
    {
      name: "zivo-cart",
      version: 1,
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as { items?: Record<string, unknown>[] };
        if (version < 1 && Array.isArray(state.items)) {
          return { ...state, items: state.items.map(migrateLegacyItem) } as unknown as CartState;
        }
        return state as unknown as CartState;
      },
      partialize: (state) => ({
        items: state.items,
        lastAddedAt: state.lastAddedAt,
      }),
    },
  ),
);
