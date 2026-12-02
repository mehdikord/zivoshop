import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAdminToken } from "@/lib/auth";
import { logActivity, extractIp, extractUserAgent, ActivityActions } from "@/lib/activity-logger";
import {
  ID_RE,
  badRequest,
  cleanName,
  isUniqueViolation,
  revalidateAttributeStorefront,
} from "@/lib/attributes-admin";

type Params = { params: Promise<{ id: string }> };

/** PATCH — rename an attribute or change its flags. */
export async function PATCH(request: NextRequest, { params }: Params) {
  const admin = await verifyAdminToken();
  if (!admin) return badRequest("Unauthorized", 401);

  const { id } = await params;
  if (!ID_RE.test(id)) return badRequest("شناسه نامعتبر است");

  const attribute = await prisma.attribute.findUnique({ where: { id: BigInt(id) } });
  if (!attribute) return badRequest("ویژگی یافت نشد", 404);

  const body = await request.json().catch(() => ({}));
  const data: { name?: string; isSelectable?: boolean; isFilterable?: boolean } = {};
  if (body.name !== undefined) {
    const name = cleanName(body.name);
    if (!name) return badRequest("نام ویژگی الزامی است (حداکثر ۱۰۰ کاراکتر)", 400, { field: "name" });
    data.name = name;
  }
  if (typeof body.isSelectable === "boolean") data.isSelectable = body.isSelectable;
  if (typeof body.isFilterable === "boolean") data.isFilterable = body.isFilterable;

  try {
    const updated = await prisma.attribute.update({ where: { id: attribute.id }, data });
    logActivity({ userType: "admin", userId: admin.id, action: ActivityActions.ATTRIBUTE_UPDATED, subjectType: "Attribute", subjectId: updated.id, properties: { name: updated.name, ...data }, ipAddress: extractIp(request.headers), userAgent: extractUserAgent(request.headers) });
    revalidateAttributeStorefront();
    return NextResponse.json({
      success: true,
      message: "ویژگی به‌روزرسانی شد",
      data: { id: updated.id.toString(), name: updated.name },
    });
  } catch (error) {
    if (isUniqueViolation(error)) return badRequest("ویژگی دیگری با این نام وجود دارد", 409, { field: "name" });
    throw error;
  }
}

/** DELETE — remove a custom attribute together with its values and product links. */
export async function DELETE(request: NextRequest, { params }: Params) {
  const admin = await verifyAdminToken();
  if (!admin) return badRequest("Unauthorized", 401);

  const { id } = await params;
  if (!ID_RE.test(id)) return badRequest("شناسه نامعتبر است");

  const attribute = await prisma.attribute.findUnique({ where: { id: BigInt(id) } });
  if (!attribute) return badRequest("ویژگی یافت نشد", 404);
  if (attribute.code !== null) {
    return badRequest(`ویژگی «${attribute.name}» یک ویژگی ثابت سیستم است و قابل حذف نیست`, 403);
  }

  await prisma.attribute.delete({ where: { id: attribute.id } });

  logActivity({ userType: "admin", userId: admin.id, action: ActivityActions.ATTRIBUTE_DELETED, subjectType: "Attribute", subjectId: attribute.id, properties: { name: attribute.name }, ipAddress: extractIp(request.headers), userAgent: extractUserAgent(request.headers) });
  revalidateAttributeStorefront();

  return NextResponse.json({ success: true, message: "ویژگی حذف شد" });
}
