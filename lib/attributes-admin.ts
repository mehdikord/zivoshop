import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/prisma/generated/prisma/client";
import { COLOR_ATTRIBUTE_CODE, HEX_RE } from "@/lib/attributes";

/**
 * Server helpers for the admin «ویژگی‌های محصول» API: validation,
 * serialization and storefront revalidation.
 */

export const ATTRIBUTE_NAME_MAX = 100;

export type AdminAttributeValue = {
  id: string;
  attributeId: string;
  name: string;
  hex: string | null;
  sortOrder: number;
  productCount: number;
};

export type AdminAttribute = {
  id: string;
  name: string;
  code: string | null;
  isSystem: boolean;
  isColor: boolean;
  isSelectable: boolean;
  isFilterable: boolean;
  sortOrder: number;
  productCount: number;
  values: AdminAttributeValue[];
};

export const ID_RE = /^\d{1,19}$/;

export function badRequest(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ success: false, message, ...extra }, { status });
}

/** Trim + collapse whitespace; null when empty or too long. */
export function cleanName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.replace(/\s+/g, " ").trim();
  if (!name || name.length > ATTRIBUTE_NAME_MAX) return null;
  return name;
}

export function cleanHex(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const hex = value.trim();
  return HEX_RE.test(hex) ? hex.toUpperCase() : null;
}

export function isUniqueViolation(error: unknown): boolean {
  return (
    !!error &&
    typeof error === "object" &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  );
}

/** Attribute changes affect every product page and the catalog filters. */
export function revalidateAttributeStorefront() {
  revalidatePath("/", "layout");
}

/** All attributes with their values and usage counts, in display order. */
export async function listAdminAttributes(): Promise<AdminAttribute[]> {
  const [attributes, perAttribute] = await Promise.all([
    prisma.attribute.findMany({
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      include: {
        values: {
          orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
          include: { _count: { select: { products: true } } },
        },
      },
    }),
    prisma.$queryRaw<{ attributeId: bigint; products: bigint }[]>`
      SELECT av.attribute_id AS attributeId, COUNT(DISTINCT pav.product_id) AS products
      FROM product_attribute_values pav
      JOIN attribute_values av ON av.id = pav.attribute_value_id
      GROUP BY av.attribute_id`,
  ]);
  const productsByAttribute = new Map(
    perAttribute.map((r) => [String(r.attributeId), Number(r.products)]),
  );

  return attributes.map((a) => ({
    id: a.id.toString(),
    name: a.name,
    code: a.code,
    isSystem: a.code !== null,
    isColor: a.code === COLOR_ATTRIBUTE_CODE,
    isSelectable: a.isSelectable,
    isFilterable: a.isFilterable,
    sortOrder: a.sortOrder,
    productCount: productsByAttribute.get(a.id.toString()) ?? 0,
    values: a.values.map((v) => ({
      id: v.id.toString(),
      attributeId: a.id.toString(),
      name: v.name,
      hex: v.hex,
      sortOrder: v.sortOrder,
      productCount: v._count.products,
    })),
  }));
}

/** `[{ id, available }]` sent by the product form; null when the field is absent. */
export function parseProductAttributeInput(raw: unknown): { id: bigint; available: boolean }[] | null {
  if (!Array.isArray(raw)) return null;
  const seen = new Set<string>();
  const items: { id: bigint; available: boolean }[] = [];
  for (const entry of raw) {
    const id = String(typeof entry === "object" && entry ? (entry as { id?: unknown }).id : entry);
    if (!ID_RE.test(id) || seen.has(id)) continue;
    seen.add(id);
    const available = typeof entry === "object" && entry ? (entry as { available?: unknown }).available !== false : true;
    items.push({ id: BigInt(id), available });
  }
  return items;
}

/** Replace every attribute value linked to a product (unknown ids are ignored). */
export async function replaceProductAttributes(
  db: Prisma.TransactionClient,
  productId: bigint,
  items: { id: bigint; available: boolean }[],
) {
  await db.productAttributeValue.deleteMany({ where: { productId } });
  if (items.length === 0) return;
  const known = await db.attributeValue.findMany({
    where: { id: { in: items.map((i) => i.id) } },
    select: { id: true },
  });
  const valid = new Set(known.map((k) => k.id.toString()));
  const rows = items
    .filter((i) => valid.has(i.id.toString()))
    .map((i) => ({ productId, attributeValueId: i.id, isAvailable: i.available }));
  if (rows.length > 0) await db.productAttributeValue.createMany({ data: rows });
}

/** Persist a drag-and-drop order: `ids[i]` gets sortOrder i + 1. */
export async function applyOrder(
  ids: unknown,
  update: (id: bigint, sortOrder: number) => Prisma.PrismaPromise<unknown>,
): Promise<boolean> {
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 1000) return false;
  const list = ids.map(String);
  if (!list.every((id) => ID_RE.test(id))) return false;
  await prisma.$transaction(list.map((id, index) => update(BigInt(id), index + 1)));
  return true;
}
