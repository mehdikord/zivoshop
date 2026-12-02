import type { Product, ProductAttribute, SelectedOption } from "@/types";

/** Code of the built-in color attribute (cannot be deleted; values carry a hex). */
export const COLOR_ATTRIBUTE_CODE = "color";

export const HEX_RE = /^#[0-9a-f]{6}$/i;

export function isColorAttribute(attr: { code: string | null | undefined }): boolean {
  return attr.code === COLOR_ATTRIBUTE_CODE;
}

/** The product's color attribute, if it has any colors linked. */
export function getColorAttribute(product: Pick<Product, "attributes">): ProductAttribute | undefined {
  return product.attributes.find(isColorAttribute);
}

/** Attributes the customer must choose a value for before buying. */
export function selectableAttributes(product: Pick<Product, "attributes">): ProductAttribute[] {
  return product.attributes.filter((a) => a.selectable && a.values.length > 0);
}

export function toSelectedOption(
  attribute: ProductAttribute,
  value: ProductAttribute["values"][number],
): SelectedOption {
  return {
    attributeId: attribute.id,
    valueId: value.id,
    name: attribute.name,
    value: value.name,
    hex: value.hex ?? null,
  };
}

/**
 * Options for adding a product straight to the cart (quick add). Returns
 * null when the customer still has a real choice to make on the product page.
 */
export function defaultOptions(product: Pick<Product, "attributes">): SelectedOption[] | null {
  const options: SelectedOption[] = [];
  for (const attribute of selectableAttributes(product)) {
    const available = attribute.values.filter((v) => v.available);
    const only = available[0];
    if (available.length !== 1 || !only) return null;
    options.push(toSelectedOption(attribute, only));
  }
  return options;
}

/** Perceived-lightness check so a check mark stays visible on any swatch. */
export function isLightColor(hex: string | null | undefined): boolean {
  const m = (hex ?? "").replace("#", "");
  if (m.length !== 6) return false;
  const r = parseInt(m.slice(0, 2), 16);
  const g = parseInt(m.slice(2, 4), 16);
  const b = parseInt(m.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
}

/** Stable identity of a set of chosen options (used in cart line keys). */
export function optionsKey(options: SelectedOption[] | undefined): string {
  return (options ?? [])
    .map((o) => `${o.name}:${o.value}`)
    .sort()
    .join("|");
}

/** «سایز: M · رنگ: مشکی» */
export function formatOptions(options: SelectedOption[] | undefined, separator = " · "): string {
  return (options ?? []).map((o) => `${o.name}: ${o.value}`).join(separator);
}

/**
 * Order lines store a JSON snapshot of the chosen options. Lines created
 * before dynamic attributes only have the legacy size / color columns.
 */
export function orderLineOptions(line: {
  options?: unknown;
  size?: string | null;
  color?: string | null;
}): SelectedOption[] {
  if (Array.isArray(line.options)) {
    return line.options
      .filter((o): o is Record<string, unknown> => !!o && typeof o === "object")
      .map((o) => ({
        name: String(o.name ?? ""),
        value: String(o.value ?? ""),
        hex: typeof o.hex === "string" ? o.hex : null,
      }))
      .filter((o) => o.name && o.value);
  }
  const legacy: SelectedOption[] = [];
  if (line.size && line.size !== "-Free") legacy.push({ name: "سایز", value: line.size });
  if (line.color && line.color !== "—") legacy.push({ name: "رنگ", value: line.color });
  return legacy;
}
