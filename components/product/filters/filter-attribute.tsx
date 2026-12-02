"use client";

import { Check } from "lucide-react";
import { useFilterContext } from "@/components/product/filters/filter-context";
import { isColorAttribute, isLightColor } from "@/lib/attributes";
import type { CatalogAttributeOption } from "@/lib/catalog";
import { cn } from "@/lib/utils";

/**
 * One filter group per dynamic attribute: color values render as swatches,
 * every other attribute as multi-select chips.
 */
export function FilterAttribute({ attribute }: { attribute: CatalogAttributeOption }) {
  const { query, handlers } = useFilterContext();

  if (isColorAttribute(attribute)) {
    return (
      <ul className="flex flex-wrap gap-2.5">
        {attribute.values.map((value) => {
          const selected = query.values.includes(value.id);
          return (
            <li key={value.id}>
              <button
                type="button"
                onClick={() => handlers.onToggleValue(value.id)}
                aria-pressed={selected}
                aria-label={`فیلتر ${attribute.name} ${value.name}`}
                title={value.name}
                className={cn(
                  "flex size-9 items-center justify-center rounded-full border border-border transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-gold-dark/50 focus-visible:outline-none",
                  selected && "border-gold-dark ring-2 ring-gold-dark/40",
                )}
                style={{ backgroundColor: value.hex ?? undefined }}
              >
                {selected ? (
                  <Check
                    className={cn("size-4", isLightColor(value.hex) ? "text-text" : "text-background")}
                    aria-hidden
                  />
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {attribute.values.map((value) => {
        const selected = query.values.includes(value.id);
        return (
          <button
            key={value.id}
            type="button"
            onClick={() => handlers.onToggleValue(value.id)}
            aria-pressed={selected}
            className={cn(
              "min-w-11 rounded-full border border-border px-3 py-1.5 text-sm text-text-secondary transition-colors hover:border-gold-dark hover:text-primary focus-visible:ring-2 focus-visible:ring-gold-dark/50 focus-visible:outline-none",
              selected && "border-gold-dark bg-gold-dark text-background hover:text-background",
            )}
          >
            {value.name}
          </button>
        );
      })}
    </div>
  );
}
