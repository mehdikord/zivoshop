import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAdminToken } from "@/lib/auth";
import { NON_REVENUE_STATUSES, ORDER_STATUSES } from "@/lib/order-status";

export const dynamic = "force-dynamic";

/** Iran has used a fixed UTC+03:30 offset since 2022 (no DST). */
const TEHRAN_OFFSET_MS = 3.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Start of the current day in Tehran, expressed as a UTC Date. */
function tehranDayStart(now: Date): Date {
  const shifted = now.getTime() + TEHRAN_OFFSET_MS;
  const dayStartShifted = shifted - (shifted % DAY_MS);
  return new Date(dayStartShifted - TEHRAN_OFFSET_MS);
}

export async function GET() {
  const admin = await verifyAdminToken();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const todayStart = tehranDayStart(now);
  const weekStart = new Date(todayStart.getTime() - 6 * DAY_MS);
  const revenueWhere = { status: { notIn: NON_REVENUE_STATUSES } };

  const [byStatus, revenueAgg, todayAgg, todayRevenueAgg, unpaidPending, weekOrders] =
    await Promise.all([
      prisma.order.groupBy({
        by: ["status"],
        _count: { _all: true },
        _sum: { total: true },
      }),
      prisma.order.aggregate({ where: revenueWhere, _sum: { total: true }, _count: { _all: true } }),
      prisma.order.count({ where: { createdAt: { gte: todayStart } } }),
      prisma.order.aggregate({
        where: { ...revenueWhere, createdAt: { gte: todayStart } },
        _sum: { total: true },
      }),
      prisma.order.count({ where: { status: "pending", paidAt: null } }),
      prisma.order.findMany({
        where: { createdAt: { gte: weekStart } },
        select: { createdAt: true, total: true, status: true },
      }),
    ]);

  const statusCounts: Record<string, number> = {};
  for (const s of ORDER_STATUSES) statusCounts[s] = 0;
  let totalOrders = 0;
  for (const row of byStatus) {
    statusCounts[row.status] = row._count._all;
    totalOrders += row._count._all;
  }

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const start = new Date(weekStart.getTime() + i * DAY_MS);
    return { date: start.toISOString(), count: 0, revenue: 0 };
  });
  for (const o of weekOrders) {
    if (!o.createdAt) continue;
    const idx = Math.floor((o.createdAt.getTime() - weekStart.getTime()) / DAY_MS);
    const bucket = last7Days[idx];
    if (!bucket) continue;
    bucket.count += 1;
    if (!NON_REVENUE_STATUSES.includes(o.status)) bucket.revenue += Number(o.total);
  }

  const revenueOrders = revenueAgg._count._all;
  const totalRevenue = Number(revenueAgg._sum.total ?? 0);

  return NextResponse.json({
    success: true,
    data: {
      totalOrders,
      statusCounts,
      totalRevenue,
      averageOrderValue: revenueOrders > 0 ? Math.round(totalRevenue / revenueOrders) : 0,
      todayCount: todayAgg,
      todayRevenue: Number(todayRevenueAgg._sum.total ?? 0),
      unpaidPending,
      last7Days,
    },
  });
}
