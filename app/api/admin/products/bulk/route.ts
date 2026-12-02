import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAdminToken } from "@/lib/auth";
import { toEnglishDigits } from "@/lib/utils";
import { logActivity, extractIp, extractUserAgent, ActivityActions } from "@/lib/activity-logger";
import { revalidateProductStorefront } from "@/lib/revalidate-storefront";

const MAX_IDS = 200;
const STATUSES = ["active", "draft", "archived"] as const;
const FLAGS = ["isNew", "isBestseller"] as const;

type BulkStatus = (typeof STATUSES)[number];
type BulkFlag = (typeof FLAGS)[number];

type BulkBody =
  | { action: "status"; ids: string[]; status: BulkStatus }
  | { action: "flag"; ids: string[]; flag: BulkFlag; value: boolean }
  | { action: "delete"; ids: string[] }
  | { action: "duplicate"; ids: string[] };

interface Failure {
  id: string;
  name: string | null;
  reason: string;
}

function parseIds(raw: unknown): bigint[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_IDS) return null;
  const ids: bigint[] = [];
  for (const value of raw) {
    const str = toEnglishDigits(String(value));
    if (!/^\d{1,18}$/.test(str)) return null;
    ids.push(BigInt(str));
  }
  return Array.from(new Set(ids));
}

async function uniqueCopySlug(slug: string): Promise<string> {
  const base = `${slug.slice(0, 480)}-copy`;
  let candidate = base;
  for (let i = 2; i < 500; i++) {
    const exists = await prisma.product.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!exists) return candidate;
    candidate = `${base}-${i}`;
  }
  return `${base}-${Date.now()}`;
}

/**
 * Bulk operations on products from the admin list:
 * - status:    set status for all ids
 * - flag:      set isNew / isBestseller
 * - delete:    delete each product (skips products that appear in orders)
 * - duplicate: clone each product as a draft (images, attribute values, details)
 */
export async function POST(request: NextRequest) {
  const admin = await verifyAdminToken();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  let body: BulkBody;
  try {
    body = (await request.json()) as BulkBody;
  } catch {
    return NextResponse.json({ success: false, message: "درخواست نامعتبر است" }, { status: 400 });
  }

  const ids = parseIds(body?.ids);
  if (!ids) {
    return NextResponse.json(
      { success: false, message: `شناسه محصولات نامعتبر است (حداکثر ${MAX_IDS} مورد)` },
      { status: 400 }
    );
  }

  const ipAddress = extractIp(request.headers);
  const userAgent = extractUserAgent(request.headers);

  const products = await prisma.product.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true, slug: true, status: true, _count: { select: { orderItems: true } } },
  });
  const found = new Set(products.map((p) => p.id));
  const failed: Failure[] = ids
    .filter((id) => !found.has(id))
    .map((id) => ({ id: id.toString(), name: null, reason: "محصول یافت نشد" }));

  switch (body.action) {
    case "status": {
      if (!STATUSES.includes(body.status)) {
        return NextResponse.json({ success: false, message: "وضعیت معتبر نیست" }, { status: 400 });
      }
      const targetIds = products.map((p) => p.id);
      const result = await prisma.product.updateMany({
        where: { id: { in: targetIds } },
        data: { status: body.status },
      });
      for (const p of products) {
        logActivity({
          userType: "admin",
          userId: admin.id,
          action: ActivityActions.PRODUCT_UPDATED,
          subjectType: "Product",
          subjectId: p.id,
          properties: { name: p.name, bulk: true, oldStatus: p.status, newStatus: body.status },
          ipAddress,
          userAgent,
        });
        revalidateProductStorefront(p.slug);
      }
      return NextResponse.json({ success: true, data: { updated: result.count, failed } });
    }

    case "flag": {
      if (!FLAGS.includes(body.flag) || typeof body.value !== "boolean") {
        return NextResponse.json({ success: false, message: "ویژگی معتبر نیست" }, { status: 400 });
      }
      const result = await prisma.product.updateMany({
        where: { id: { in: products.map((p) => p.id) } },
        data: { [body.flag]: body.value },
      });
      for (const p of products) {
        logActivity({
          userType: "admin",
          userId: admin.id,
          action: ActivityActions.PRODUCT_UPDATED,
          subjectType: "Product",
          subjectId: p.id,
          properties: { name: p.name, bulk: true, [body.flag]: body.value },
          ipAddress,
          userAgent,
        });
        revalidateProductStorefront(p.slug);
      }
      return NextResponse.json({ success: true, data: { updated: result.count, failed } });
    }

    case "delete": {
      let deleted = 0;
      for (const p of products) {
        if (p._count.orderItems > 0) {
          failed.push({
            id: p.id.toString(),
            name: p.name,
            reason: `در ${p._count.orderItems.toLocaleString("fa-IR")} سفارش استفاده شده است`,
          });
          continue;
        }
        try {
          await prisma.product.delete({ where: { id: p.id } });
          deleted++;
          logActivity({
            userType: "admin",
            userId: admin.id,
            action: ActivityActions.PRODUCT_DELETED,
            subjectType: "Product",
            subjectId: p.id,
            properties: { name: p.name, bulk: true },
            ipAddress,
            userAgent,
          });
          revalidateProductStorefront(p.slug);
        } catch {
          failed.push({ id: p.id.toString(), name: p.name, reason: "خطا در حذف" });
        }
      }
      return NextResponse.json({ success: true, data: { updated: deleted, failed } });
    }

    case "duplicate": {
      const created: { id: string; name: string; slug: string }[] = [];
      for (const p of products) {
        try {
          const source = await prisma.product.findUnique({
            where: { id: p.id },
            include: { images: true, attributeValues: true, details: true },
          });
          if (!source) continue;
          const slug = await uniqueCopySlug(source.slug);
          const copy = await prisma.$transaction(async (tx) => {
            const product = await tx.product.create({
              data: {
                categoryId: source.categoryId,
                brandId: source.brandId,
                name: `${source.name} (کپی)`.slice(0, 500),
                slug,
                description: source.description,
                price: source.price,
                discountPrice: source.discountPrice,
                discountPercent: source.discountPercent,
                stock: source.stock,
                status: "draft",
                isNew: source.isNew,
                isBestseller: source.isBestseller,
                seoTitle: source.seoTitle,
                seoDescription: source.seoDescription,
                sortOrder: source.sortOrder,
              },
            });
            if (source.images.length > 0) {
              await tx.productImage.createMany({
                data: source.images.map((img) => ({
                  productId: product.id,
                  path: img.path,
                  alt: img.alt,
                  sortOrder: img.sortOrder,
                })),
              });
            }
            if (source.attributeValues.length > 0) {
              await tx.productAttributeValue.createMany({
                data: source.attributeValues.map((v) => ({
                  productId: product.id,
                  attributeValueId: v.attributeValueId,
                  isAvailable: v.isAvailable,
                })),
              });
            }
            if (source.details.length > 0) {
              await tx.productDetail.createMany({
                data: source.details.map((d) => ({
                  productId: product.id,
                  type: d.type,
                  content: d.content,
                  src: d.src,
                  alt: d.alt,
                  sortOrder: d.sortOrder,
                })),
              });
            }
            return product;
          });
          created.push({ id: copy.id.toString(), name: copy.name, slug: copy.slug });
          logActivity({
            userType: "admin",
            userId: admin.id,
            action: ActivityActions.PRODUCT_CREATED,
            subjectType: "Product",
            subjectId: copy.id,
            properties: { name: copy.name, duplicatedFrom: p.id.toString() },
            ipAddress,
            userAgent,
          });
        } catch {
          failed.push({ id: p.id.toString(), name: p.name, reason: "خطا در کپی محصول" });
        }
      }
      return NextResponse.json({ success: true, data: { updated: created.length, created, failed } });
    }

    default:
      return NextResponse.json({ success: false, message: "عملیات نامعتبر است" }, { status: 400 });
  }
}
