import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAdminToken } from "@/lib/auth";
import { logActivity, extractIp, extractUserAgent, ActivityActions } from "@/lib/activity-logger";
import { COLOR_ATTRIBUTE_CODE } from "@/lib/attributes";
import {
  ID_RE,
  badRequest,
  cleanHex,
  cleanName,
  isUniqueViolation,
  revalidateAttributeStorefront,
} from "@/lib/attributes-admin";

type Params = { params: Promise<{ id: string }> };

async function findValue(id: string) {
  if (!ID_RE.test(id)) return null;
  return prisma.attributeValue.findUnique({
    where: { id: BigInt(id) },
    include: { attribute: { select: { id: true, name: true, code: true } } },
  });
}

/** PATCH — rename a value (and change the hex of a color). */
export async function PATCH(request: NextRequest, { params }: Params) {
  const admin = await verifyAdminToken();
  if (!admin) return badRequest("Unauthorized", 401);

  const value = await findValue((await params).id);
  if (!value) return badRequest("مقدار یافت نشد", 404);

  const body = await request.json().catch(() => ({}));
  const data: { name?: string; hex?: string } = {};
  if (body.name !== undefined) {
    const name = cleanName(body.name);
    if (!name) return badRequest("عنوان مقدار الزامی است (حداکثر ۱۰۰ کاراکتر)", 400, { field: "name" });
    data.name = name;
  }
  if (body.hex !== undefined && value.attribute.code === COLOR_ATTRIBUTE_CODE) {
    const hex = cleanHex(body.hex);
    if (!hex) return badRequest("کد رنگ معتبر وارد کنید (مثلاً #1C0E05)", 400, { field: "hex" });
    data.hex = hex;
  }

  try {
    const updated = await prisma.attributeValue.update({ where: { id: value.id }, data });
    logActivity({ userType: "admin", userId: admin.id, action: ActivityActions.ATTRIBUTE_VALUE_UPDATED, subjectType: "AttributeValue", subjectId: updated.id, properties: { attribute: value.attribute.name, from: value.name, ...data }, ipAddress: extractIp(request.headers), userAgent: extractUserAgent(request.headers) });
    revalidateAttributeStorefront();
    return NextResponse.json({
      success: true,
      message: "مقدار به‌روزرسانی شد",
      data: { id: updated.id.toString(), name: updated.name, hex: updated.hex },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return badRequest(`«${data.name}» از قبل در «${value.attribute.name}» وجود دارد`, 409, { field: "name" });
    }
    throw error;
  }
}

/** DELETE — remove a value; it is also unlinked from every product. */
export async function DELETE(request: NextRequest, { params }: Params) {
  const admin = await verifyAdminToken();
  if (!admin) return badRequest("Unauthorized", 401);

  const value = await findValue((await params).id);
  if (!value) return badRequest("مقدار یافت نشد", 404);

  await prisma.attributeValue.delete({ where: { id: value.id } });

  logActivity({ userType: "admin", userId: admin.id, action: ActivityActions.ATTRIBUTE_VALUE_DELETED, subjectType: "AttributeValue", subjectId: value.id, properties: { attribute: value.attribute.name, name: value.name }, ipAddress: extractIp(request.headers), userAgent: extractUserAgent(request.headers) });
  revalidateAttributeStorefront();

  return NextResponse.json({ success: true, message: `«${value.name}» حذف شد` });
}
