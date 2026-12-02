import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAdminToken } from "@/lib/auth";
import { logActivity, extractIp, extractUserAgent, ActivityActions } from "@/lib/activity-logger";
import {
  applyOrder,
  badRequest,
  cleanName,
  isUniqueViolation,
  listAdminAttributes,
  revalidateAttributeStorefront,
} from "@/lib/attributes-admin";

/** GET — every attribute with its values and usage counts (small, unpaginated). */
export async function GET() {
  const admin = await verifyAdminToken();
  if (!admin) return badRequest("Unauthorized", 401);

  return NextResponse.json({ success: true, data: await listAdminAttributes() });
}

/** POST — create a custom attribute. */
export async function POST(request: NextRequest) {
  const admin = await verifyAdminToken();
  if (!admin) return badRequest("Unauthorized", 401);

  const body = await request.json().catch(() => ({}));
  const name = cleanName(body.name);
  if (!name) return badRequest("نام ویژگی الزامی است (حداکثر ۱۰۰ کاراکتر)", 400, { field: "name" });

  const last = await prisma.attribute.aggregate({ _max: { sortOrder: true } });

  try {
    const attribute = await prisma.attribute.create({
      data: {
        name,
        isSelectable: body.isSelectable !== false,
        isFilterable: body.isFilterable !== false,
        sortOrder: (last._max.sortOrder ?? 0) + 1,
      },
    });

    logActivity({ userType: "admin", userId: admin.id, action: ActivityActions.ATTRIBUTE_CREATED, subjectType: "Attribute", subjectId: attribute.id, properties: { name }, ipAddress: extractIp(request.headers), userAgent: extractUserAgent(request.headers) });
    revalidateAttributeStorefront();

    return NextResponse.json(
      { success: true, message: "ویژگی ایجاد شد", data: { id: attribute.id.toString(), name: attribute.name } },
      { status: 201 },
    );
  } catch (error) {
    if (isUniqueViolation(error)) return badRequest("ویژگی دیگری با این نام وجود دارد", 409, { field: "name" });
    throw error;
  }
}

/** PUT — reorder attributes: `{ ids: string[] }` in the new order. */
export async function PUT(request: NextRequest) {
  const admin = await verifyAdminToken();
  if (!admin) return badRequest("Unauthorized", 401);

  const body = await request.json().catch(() => ({}));
  const ok = await applyOrder(body.ids, (id, sortOrder) =>
    // updateMany: an id deleted meanwhile is skipped instead of failing the batch.
    prisma.attribute.updateMany({ where: { id }, data: { sortOrder } }),
  );
  if (!ok) return badRequest("ترتیب ارسال‌شده معتبر نیست");

  revalidateAttributeStorefront();
  return NextResponse.json({ success: true, message: "ترتیب ویژگی‌ها ذخیره شد" });
}
