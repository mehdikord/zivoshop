import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAdminToken } from "@/lib/auth";

const LOW_STOCK_THRESHOLD = 5;

/** Catalog-wide KPI counters for the admin products list. */
export async function GET() {
  const admin = await verifyAdminToken();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const [total, active, draft, archived, lowStock, outOfStock, discounted] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: { status: "active" } }),
    prisma.product.count({ where: { status: "draft" } }),
    prisma.product.count({ where: { status: "archived" } }),
    prisma.product.count({ where: { stock: { gt: 0, lte: LOW_STOCK_THRESHOLD } } }),
    prisma.product.count({ where: { stock: { lte: 0 } } }),
    prisma.product.count({ where: { discountPrice: { not: null } } }),
  ]);

  return NextResponse.json({
    success: true,
    data: {
      total,
      active,
      draft,
      archived,
      lowStock,
      outOfStock,
      discounted,
      lowStockThreshold: LOW_STOCK_THRESHOLD,
    },
  });
}
