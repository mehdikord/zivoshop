import type { Prisma } from "@/prisma/generated/prisma/client";
import { COLOR_ATTRIBUTE_CODE } from "@/lib/attributes";
import type { SelectedOption } from "@/types";

/**
 * Server-side check of the options a customer chose for each order line.
 *
 * Every choosable attribute linked to the product must have exactly one
 * available value picked. Options are matched by value id, or — for carts
 * saved before dynamic attributes — by attribute and value name. The result
 * is an authoritative snapshot taken from the database, not from the client.
 */

type RequestedOption = { valueId?: unknown; name?: unknown; value?: unknown };

export type ResolvedLine = {
  options: SelectedOption[];
  /** Legacy columns, still filled for reports that read them. */
  size: string | null;
  color: string | null;
};

export class OrderOptionError extends Error {}

export async function resolveOrderOptions(
  db: Prisma.TransactionClient,
  lines: { productId: string; name?: string; options?: unknown }[],
): Promise<ResolvedLine[]> {
  const productIds = [...new Set(lines.map((l) => l.productId).filter((id) => /^\d{1,19}$/.test(id)))];
  const products = await db.product.findMany({
    where: { id: { in: productIds.map((id) => BigInt(id)) } },
    select: {
      id: true,
      name: true,
      attributeValues: {
        select: {
          isAvailable: true,
          attributeValue: {
            select: {
              id: true,
              name: true,
              hex: true,
              sortOrder: true,
              attribute: { select: { id: true, name: true, code: true, isSelectable: true, sortOrder: true } },
            },
          },
        },
      },
    },
  });
  const byId = new Map(products.map((p) => [p.id.toString(), p]));

  return lines.map((line) => {
    const product = byId.get(line.productId);
    if (!product) throw new OrderOptionError("یکی از محصولات سبد خرید دیگر موجود نیست");

    const requested: RequestedOption[] = Array.isArray(line.options) ? line.options : [];

    // Choosable attributes of this product, in display order.
    const attributes = new Map<
      string,
      { name: string; code: string | null; sortOrder: number; values: { id: string; name: string; hex: string | null; available: boolean }[] }
    >();
    for (const link of product.attributeValues) {
      const attr = link.attributeValue.attribute;
      if (!attr.isSelectable) continue;
      const key = attr.id.toString();
      const entry = attributes.get(key) ?? { name: attr.name, code: attr.code, sortOrder: attr.sortOrder, values: [] };
      entry.values.push({
        id: link.attributeValue.id.toString(),
        name: link.attributeValue.name,
        hex: link.attributeValue.hex,
        available: link.isAvailable,
      });
      attributes.set(key, entry);
    }

    const options: SelectedOption[] = [];
    let size: string | null = null;
    let color: string | null = null;

    const ordered = [...attributes.entries()].sort((a, b) => a[1].sortOrder - b[1].sortOrder);
    for (const [attributeId, attr] of ordered) {
      const match = attr.values.find((v) =>
        requested.some(
          (r) =>
            String(r.valueId ?? "") === v.id ||
            (String(r.name ?? "") === attr.name && String(r.value ?? "") === v.name),
        ),
      );
      if (!match) {
        throw new OrderOptionError(`لطفاً ${attr.name} محصول «${product.name}» را در سبد خرید انتخاب کنید`);
      }
      if (!match.available) {
        throw new OrderOptionError(`${attr.name} «${match.name}» از محصول «${product.name}» ناموجود شده است`);
      }
      options.push({ attributeId, valueId: match.id, name: attr.name, value: match.name, hex: match.hex });
      if (attr.code === COLOR_ATTRIBUTE_CODE) color = match.name;
      else if (attr.name.includes("سایز") && size === null) size = match.name;
    }

    return { options, size, color };
  });
}
