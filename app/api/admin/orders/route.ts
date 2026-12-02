import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@/prisma/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { verifyAdminToken } from "@/lib/auth";
import { toEnglishDigits } from "@/lib/utils";
import { ORDER_STATUSES, isOrderStatus } from "@/lib/order-status";

function parseDate(value: string): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function GET(request: NextRequest) {
  const admin = await verifyAdminToken();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1") || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get("pageSize") ?? "10") || 10));
  const search = toEnglishDigits(searchParams.get("search") ?? "").trim();
  const sortBy = searchParams.get("sortBy") ?? "createdAt";
  const sortOrder = searchParams.get("sortOrder") ?? "desc";
  const status = searchParams.get("status") ?? "";
  const userId = toEnglishDigits(searchParams.get("userId") ?? "");
  const paid = searchParams.get("paid") ?? "";
  const startDate = parseDate(searchParams.get("startDate") ?? "");
  const endDate = parseDate(searchParams.get("endDate") ?? "");

  // Filters shared by the list and the per-status counters (everything except status).
  const baseWhere: Prisma.OrderWhereInput = {};
  if (search) {
    baseWhere.OR = [
      { orderNumber: { contains: search } },
      { receiverName: { contains: search } },
      { receiverPhone: { contains: search } },
      { trackNo: { contains: search } },
      { city: { contains: search } },
      { user: { mobile: { contains: search } } },
      { user: { name: { contains: search } } },
    ];
  }
  if (/^\d+$/.test(userId)) baseWhere.userId = BigInt(userId);
  if (paid === "yes") baseWhere.paidAt = { not: null };
  else if (paid === "no") baseWhere.paidAt = null;
  if (startDate || endDate) {
    baseWhere.createdAt = {
      ...(startDate ? { gte: startDate } : {}),
      ...(endDate ? { lte: endDate } : {}),
    };
  }

  const where: Prisma.OrderWhereInput = { ...baseWhere };
  if (isOrderStatus(status)) where.status = status;

  const allowedSort = ["orderNumber", "total", "status", "createdAt", "updatedAt"] as const;
  const actualSort = (allowedSort as readonly string[]).includes(sortBy) ? sortBy : "createdAt";

  const [orders, total, grouped] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { [actualSort]: sortOrder === "asc" ? "asc" : "desc" },
      include: {
        user: { select: { id: true, name: true, mobile: true } },
        items: {
          take: 4,
          orderBy: { id: "asc" },
          include: {
            product: {
              select: {
                id: true,
                name: true,
                images: { take: 1, orderBy: { sortOrder: "asc" }, select: { path: true } },
              },
            },
          },
        },
        _count: { select: { items: true } },
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.order.count({ where }),
    prisma.order.groupBy({ by: ["status"], where: baseWhere, _count: { _all: true } }),
  ]);

  const statusCounts: Record<string, number> = { all: 0 };
  for (const s of ORDER_STATUSES) statusCounts[s] = 0;
  for (const row of grouped) {
    statusCounts[row.status] = row._count._all;
    statusCounts.all = (statusCounts.all ?? 0) + row._count._all;
  }

  return NextResponse.json({
    success: true,
    data: orders.map((o) => ({
      id: o.id.toString(),
      orderNumber: o.orderNumber,
      status: o.status,
      subtotal: o.subtotal.toString(),
      discountTotal: o.discountTotal.toString(),
      shippingCost: o.shippingCost.toString(),
      couponDiscount: o.couponDiscount.toString(),
      total: o.total.toString(),
      receiverName: o.receiverName,
      receiverPhone: o.receiverPhone,
      province: o.province,
      city: o.city,
      trackNo: o.trackNo,
      paidAt: o.paidAt?.toISOString() ?? null,
      shippedAt: o.shippedAt?.toISOString() ?? null,
      deliveredAt: o.deliveredAt?.toISOString() ?? null,
      cancelledAt: o.cancelledAt?.toISOString() ?? null,
      createdAt: o.createdAt?.toISOString() ?? null,
      userId: o.userId.toString(),
      userName: o.user?.name ?? null,
      userMobile: o.user?.mobile ?? null,
      itemCount: o._count.items,
      firstItems: o.items.map((item) => ({
        productId: item.productId.toString(),
        name: item.productName,
        image: item.productImage ?? item.product?.images[0]?.path ?? null,
        quantity: item.quantity,
        unitPrice: item.unitPrice.toString(),
        total: item.total.toString(),
      })),
    })),
    meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize), statusCounts },
  });
}
