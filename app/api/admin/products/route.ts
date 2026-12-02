import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAdminToken } from "@/lib/auth";
import { toEnglishDigits } from "@/lib/utils";
import { logActivity, extractIp, extractUserAgent, ActivityActions } from "@/lib/activity-logger";
import { revalidateProductStorefront } from "@/lib/revalidate-storefront";
import { parseProductAttributeInput, replaceProductAttributes } from "@/lib/attributes-admin";

const LOW_STOCK_THRESHOLD = 5;
const PRODUCT_STATUSES = ["active", "draft", "archived"];

export async function GET(request: NextRequest) {
  const admin = await verifyAdminToken();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1") || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get("pageSize") ?? "10") || 10));
  const search = (searchParams.get("search") ?? "").trim();
  const sortBy = searchParams.get("sortBy") ?? "createdAt";
  const sortOrder = searchParams.get("sortOrder") ?? "desc";
  const categoryId = toEnglishDigits(searchParams.get("categoryId") ?? "");
  const brandId = toEnglishDigits(searchParams.get("brandId") ?? "");
  const status = searchParams.get("status") ?? "";
  /** "low" (1..LOW_STOCK_THRESHOLD) | "out" (0) | "in" (> 0) */
  const stock = searchParams.get("stock") ?? "";
  /** "new" | "bestseller" | "discount" */
  const flag = searchParams.get("flag") ?? "";

  const where: Record<string, unknown> = {};
  if (search) {
    const numericSearch = toEnglishDigits(search);
    where.OR = [
      { name: { contains: search } },
      { slug: { contains: search } },
      ...(/^\d{1,18}$/.test(numericSearch) ? [{ id: BigInt(numericSearch) }] : []),
    ];
  }
  if (/^\d+$/.test(categoryId)) where.categoryId = BigInt(categoryId);
  if (/^\d+$/.test(brandId)) where.brandId = BigInt(brandId);
  if (PRODUCT_STATUSES.includes(status)) where.status = status;
  if (stock === "low") where.stock = { gt: 0, lte: LOW_STOCK_THRESHOLD };
  else if (stock === "out") where.stock = { lte: 0 };
  else if (stock === "in") where.stock = { gt: 0 };
  if (flag === "new") where.isNew = true;
  else if (flag === "bestseller") where.isBestseller = true;
  else if (flag === "discount") where.discountPrice = { not: null };

  const allowedSort = ["name", "price", "stock", "rating", "createdAt", "updatedAt", "sortOrder", "reviewCount"];
  const actualSort = allowedSort.includes(sortBy) ? sortBy : "createdAt";
  const direction = sortOrder === "asc" ? "asc" : "desc";

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: [{ [actualSort]: direction }, { id: direction }],
      include: {
        category: { select: { id: true, name: true } },
        brand: { select: { id: true, name: true } },
        images: { take: 1, orderBy: { sortOrder: "asc" } },
        _count: {
          select: {
            attributeValues: true,
            images: true,
            orderItems: true,
          },
        },
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.product.count({ where }),
  ]);

  return NextResponse.json({
    success: true,
    data: products.map((p) => ({
      id: p.id.toString(),
      name: p.name,
      slug: p.slug,
      price: p.price.toString(),
      discountPrice: p.discountPrice?.toString() ?? null,
      discountPercent: p.discountPercent,
      stock: p.stock,
      rating: Number(p.rating),
      reviewCount: p.reviewCount,
      status: p.status,
      isNew: p.isNew,
      isBestseller: p.isBestseller,
      sortOrder: p.sortOrder,
      createdAt: p.createdAt?.toISOString() ?? null,
      categoryName: p.category.name,
      categoryId: p.category.id.toString(),
      brandName: p.brand.name,
      brandId: p.brand.id.toString(),
      thumbnail: p.images[0]?.path ?? null,
      attributeValueCount: p._count.attributeValues,
      imageCount: p._count.images,
      orderCount: p._count.orderItems,
      updatedAt: p.updatedAt?.toISOString() ?? null,
    })),
    meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
  });
}

export async function POST(request: NextRequest) {
  const admin = await verifyAdminToken();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const {
    name, slug, description, categoryId, brandId,
    price, discountPrice, discountPercent,
    stock, status, isNew, isBestseller,
    seoTitle, seoDescription, sortOrder,
    images,
  } = body;
  const attributeValues = parseProductAttributeInput(body.attributeValues);

  if (!name || !slug || !categoryId || !brandId || price === undefined || price === "" || price === null) {
    return NextResponse.json(
      { success: false, message: "نام، slug، دسته‌بندی، برند و قیمت الزامی است" },
      { status: 400 }
    );
  }

  const existing = await prisma.product.findUnique({ where: { slug } });
  if (existing) {
    return NextResponse.json({ success: false, message: "این slug قبلاً استفاده شده" }, { status: 409 });
  }

  const product = await prisma.product.create({
    data: {
      name,
      slug,
      description: description || "",
      categoryId: BigInt(categoryId),
      brandId: BigInt(brandId),
      price: BigInt(toEnglishDigits(price)),
      discountPrice:
        discountPrice !== undefined && discountPrice !== "" && discountPrice !== null
          ? BigInt(toEnglishDigits(discountPrice))
          : null,
      discountPercent:
        discountPercent !== undefined && discountPercent !== "" && discountPercent !== null
          ? Number(toEnglishDigits(discountPercent))
          : null,
      stock: stock !== undefined && stock !== "" ? Number(toEnglishDigits(stock)) : 0,
      status: status || "active",
      isNew: isNew ?? false,
      isBestseller: isBestseller ?? false,
      seoTitle: seoTitle || null,
      seoDescription: seoDescription || null,
      sortOrder: sortOrder !== undefined ? Number(toEnglishDigits(sortOrder)) : 0,
    },
  });

  logActivity({ userType: "admin", userId: admin.id, action: ActivityActions.PRODUCT_CREATED, subjectType: "Product", subjectId: product.id, properties: { name: product.name, price: product.price.toString() }, ipAddress: extractIp(request.headers), userAgent: extractUserAgent(request.headers) });

  // Link attribute values (رنگ، سایز، ...)
  if (attributeValues && attributeValues.length > 0) {
    await replaceProductAttributes(prisma, product.id, attributeValues);
  }

  // Link images
  if (images && Array.isArray(images) && images.length > 0) {
    await prisma.productImage.createMany({
      data: images.map((img: { path: string; alt?: string }, idx: number) => ({
        productId: product.id,
        path: img.path,
        alt: img.alt || null,
        sortOrder: idx,
      })),
    });
  }

  revalidateProductStorefront(product.slug);

  return NextResponse.json({
    success: true,
    data: { id: product.id.toString(), name: product.name, slug: product.slug },
  }, { status: 201 });
}
