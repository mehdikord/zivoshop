import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAdminToken } from "@/lib/auth";
import { logActivity, extractIp, extractUserAgent, ActivityActions } from "@/lib/activity-logger";
import {
  ORDER_STATUS_LABELS,
  canTransition,
  isOrderStatus,
  statusTimestampPatch,
  type OrderStatusValue,
} from "@/lib/order-status";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await verifyAdminToken();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ success: false, message: "شناسه سفارش نامعتبر است" }, { status: 400 });
  }

  const body = await request.json().catch(() => ({}));
  const { status, note, trackNo } = body as { status?: unknown; note?: unknown; trackNo?: unknown };

  const order = await prisma.order.findUnique({ where: { id: BigInt(id) } });
  if (!order) {
    return NextResponse.json({ success: false, message: "سفارش یافت نشد" }, { status: 404 });
  }

  const updateData: Record<string, unknown> = {};
  let nextStatus: OrderStatusValue = order.status;

  if (status !== undefined && status !== null && status !== "") {
    if (!isOrderStatus(status)) {
      return NextResponse.json({ success: false, message: "وضعیت معتبر نیست" }, { status: 400 });
    }
    if (!canTransition(order.status, status)) {
      return NextResponse.json(
        {
          success: false,
          message: `تغییر وضعیت از «${ORDER_STATUS_LABELS[order.status]}» به «${ORDER_STATUS_LABELS[status]}» مجاز نیست`,
        },
        { status: 400 }
      );
    }
    nextStatus = status;
    updateData.status = status;
    Object.assign(updateData, statusTimestampPatch(status, order));
  }

  let trackChanged = false;
  if (trackNo !== undefined && trackNo !== null) {
    if (typeof trackNo !== "string") {
      return NextResponse.json({ success: false, message: "کد رهگیری معتبر نیست" }, { status: 400 });
    }
    const cleaned = trackNo.trim() || null;
    if (cleaned !== order.trackNo) {
      updateData.trackNo = cleaned;
      trackChanged = true;
    }
  }

  if (Object.keys(updateData).length === 0) {
    return NextResponse.json({ success: false, message: "هیچ تغییری اعمال نشد" }, { status: 400 });
  }

  const noteText = typeof note === "string" && note.trim() ? note.trim() : null;
  const historyNote =
    noteText ??
    (trackChanged && updateData.trackNo
      ? `کد رهگیری ثبت شد: ${updateData.trackNo as string}`
      : trackChanged
        ? "کد رهگیری حذف شد"
        : null);

  const [updated] = await prisma.$transaction([
    prisma.order.update({ where: { id: order.id }, data: updateData }),
    prisma.orderStatusHistory.create({
      data: {
        orderId: order.id,
        status: nextStatus,
        note: historyNote,
        adminId: BigInt(admin.id),
      },
    }),
  ]);

  logActivity({
    userType: "admin",
    userId: admin.id,
    action: ActivityActions.ORDER_STATUS_CHANGED,
    subjectType: "Order",
    subjectId: updated.id,
    properties: {
      orderNumber: updated.orderNumber,
      oldStatus: order.status,
      newStatus: updated.status,
      trackNo: updated.trackNo ?? undefined,
    },
    ipAddress: extractIp(request.headers),
    userAgent: extractUserAgent(request.headers),
  });

  return NextResponse.json({
    success: true,
    data: {
      id: updated.id.toString(),
      orderNumber: updated.orderNumber,
      status: updated.status,
      trackNo: updated.trackNo,
    },
  });
}
