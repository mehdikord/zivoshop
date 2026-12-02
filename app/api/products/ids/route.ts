import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mapProduct, productInclude } from "@/lib/storefront";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ids } = body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { success: false, message: "شناسه‌های محصول الزامی هستند" },
        { status: 400 }
      );
    }

    if (ids.length > 50) {
      return NextResponse.json(
        { success: false, message: "حداکثر ۵۰ محصول در هر درخواست" },
        { status: 400 }
      );
    }

    const validIds = ids.map(String).filter((id) => /^\d{1,19}$/.test(id));
    const products = await prisma.product.findMany({
      where: { id: { in: validIds.map((id) => BigInt(id)) }, status: "active" },
      include: productInclude,
    });

    const mapped = await Promise.all(products.map(mapProduct));

    // Preserve original order of requested ids
    const idToProduct = new Map(mapped.map((p) => [p.id, p]));
    const ordered = validIds.map((id) => idToProduct.get(id)).filter(Boolean);

    return NextResponse.json({
      success: true,
      data: ordered,
    });
  } catch (error) {
    console.error("POST /api/products/ids error:", error);
    return NextResponse.json(
      { success: false, message: "خطا در دریافت محصولات" },
      { status: 500 }
    );
  }
}
