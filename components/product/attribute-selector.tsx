"use client";

import { Check, Ruler } from "lucide-react";
import { SizeGuideDialog } from "@/components/product/size-guide-dialog";
import { isColorAttribute, isLightColor } from "@/lib/attributes";
import { cn } from "@/lib/utils";
import type { ProductAttribute } from "@/types";

/**
 * Picker for one dynamic attribute on the product page (PRD §17–18).
 * Color → round swatches; any other attribute → chips. Values the product
 * has marked unavailable are struck out and cannot be chosen.
 */
export function AttributeSelector({
  attribute,
  value,
  onChange,
  invalid,
}: {
  attribute: ProductAttribute;
  /** Selected value id. */
  value: string | null;
  onChange: (valueId: string) => void;
  invalid?: boolean;
}) {
  const selected = attribute.values.find((v) => v.id === value);
  const isColor = isColorAttribute(attribute);
  // The size guide only makes sense for size-like attributes.
  const showSizeGuide = !isColor && attribute.name.includes("سایز");
  const labelId = `attr-${attribute.id}-label`;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <span id={labelId} className="text-sm font-semibold text-text">
          {attribute.name}
          {selected ? (
            <span className={cn("ms-2 font-bold", isColor ? "text-text" : "text-gold-dark")}>
              {isColor ? "— " : ""}
              {selected.name}
            </span>
          ) : null}
        </span>
        {showSizeGuide ? (
          <SizeGuideDialog
            trigger={
              <button
                type="button"
                className="inline-flex items-center gap-1.5 text-xs text-text-muted underline-offset-4 transition-colors hover:text-primary hover:underline"
              >
                <Ruler className="size-3.5" aria-hidden />
                راهنمای سایز
              </button>
            }
          />
        ) : null}
      </div>

      <div
        role="radiogroup"
        aria-labelledby={labelId}
        aria-invalid={invalid || undefined}
        className={cn("flex flex-wrap", isColor ? "gap-2.5" : "gap-2")}
      >
        {attribute.values.map((option) => {
          const isSelected = option.id === value;
          const off = !option.available;
          const label = off ? `${option.name} (ناموجود)` : option.name;

          if (isColor) {
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={label}
                title={label}
                disabled={off}
                onClick={() => onChange(option.id)}
                className={cn(
                  "relative flex size-10 items-center justify-center rounded-full border border-border transition-all",
                  "hover:scale-105 focus-visible:ring-2 focus-visible:ring-gold-dark/50 focus-visible:outline-none",
                  isSelected && "ring-2 ring-gold-dark ring-offset-2 ring-offset-background",
                  off && "cursor-not-allowed opacity-50 grayscale hover:scale-100",
                )}
                style={{ backgroundColor: option.hex ?? undefined }}
              >
                {isSelected ? (
                  <Check
                    className={cn("size-4", isLightColor(option.hex) ? "text-text" : "text-background")}
                    aria-hidden
                  />
                ) : null}
                {off ? (
                  <span className="pointer-events-none absolute h-px w-7 rotate-45 bg-text/60" aria-hidden />
                ) : null}
              </button>
            );
          }

          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={label}
              disabled={off}
              onClick={() => onChange(option.id)}
              className={cn(
                "min-w-12 rounded-xl border border-border px-3 py-2 text-sm font-semibold text-text transition-colors",
                "hover:border-gold-dark focus-visible:ring-2 focus-visible:ring-gold-dark/50 focus-visible:outline-none",
                isSelected && "border-gold-dark bg-gold-dark text-background hover:text-background",
                off &&
                  "cursor-not-allowed text-text-muted/50 line-through hover:border-border hover:text-text-muted/50",
              )}
            >
              {option.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
