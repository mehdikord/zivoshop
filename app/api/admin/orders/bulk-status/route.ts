import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAdminToken } from "@/lib/auth";
import { logActivity, extractIp, extractUserAgent, ActivityActions } from "@/lib/activity-logger";
import {
  ORDER_STATUS_LABELS,
  canTransition,
  isOrderStatus,
  statusTimestampPatch,
} from "@/lib/order-status";

const MAX_BULK = 100;

/**
 * Change the status of several orders at once.
 * Each order is validated against the allowed transitions individually;
 * orders that cannot move are reported in `failed` instead of aborting the batch.
 */
export async function POST(request: NextRequest) {
  const admin = await verifyAdminToken();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const { ids, status, note } = body as { ids?: unknown; status?: unknown; note?: unknown };

  if (!isOrderStatus(status)) {
    return NextResponse.json({ success: false, message: "وضعیت معتبر نیست" }, { status: 400 });
  }
  if (!Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ success: false, message: "هیچ سفارشی انتخاب نشده" }, { status: 400 });
  }
  if (ids.length > MAX_BULK) {
    return NextResponse.json(
      { success: false, message: `حداکثر ${MAX_BULK} سفارش در هر بار قابل تغییر است` },
      { status: 400 }
    );
  }

  const idList = [...new Set(ids.map(String).filter((v) => /^\d+$/.test(v)))].map((v) => BigInt(v));
  const orders = await prisma.order.findMany({ where: { id: { in: idList } } });
  const noteText = typeof note === "string" && note.trim() ? note.trim() : null;
  const adminId = BigInt(admin.id);
  const ip = extractIp(request.headers);
  const ua = extractUserAgent(request.headers);

  const updated: { id: string; orderNumber: string; status: string }[] = [];
  const failed: { id: string; orderNumber: string | null; message: string }[] = [];

  const found = new Set(orders.map((o) => o.id.toString()));
  for (const id of idList) {
    if (!found.has(id.toString())) {
      failed.push({ id: id.toString(), orderNumber: null, message: "سفارش یافت نشد" });
    }
  }

  for (const order of orders) {
    if (!canTransition(order.status, status)) {
      failed.push({
        id: order.id.toString(),
        orderNumber: order.orderNumber,
        message: `از «${ORDER_STATUS_LABELS[order.status]}» به «${ORDER_STATUS_LABELS[status]}» مجاز نیست`,
      });
      continue;
    }

    try {
      await prisma.$transaction([
        prisma.order.update({
          where: { id: order.id },
          data: { status, ...statusTimestampPatch(status, order) },
        }),
        prisma.orderStatusHistory.create({
          data: { orderId: order.id, status, note: noteText ?? "تغییر وضعیت گروهی", adminId },
        }),
      ]);
      updated.push({ id: order.id.toString(), orderNumber: order.orderNumber, status });
      logActivity({
        userType: "admin",
        userId: admin.id,
        action: ActivityActions.ORDER_STATUS_CHANGED,
        subjectType: "Order",
        subjectId: order.id,
        properties: { orderNumber: order.orderNumber, oldStatus: order.status, newStatus: status, bulk: true },
        ipAddress: ip,
        userAgent: ua,
      });
    } catch {
      failed.push({ id: order.id.toString(), orderNumber: order.orderNumber, message: "خطا در ذخیره" });
    }
  }

  return NextResponse.json({
    success: true,
    data: { updated, failed },
  });
}
