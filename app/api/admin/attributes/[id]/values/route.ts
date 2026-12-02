import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAdminToken } from "@/lib/auth";
import { logActivity, extractIp, extractUserAgent, ActivityActions } from "@/lib/activity-logger";
import { COLOR_ATTRIBUTE_CODE } from "@/lib/attributes";
import {
  ID_RE,
  applyOrder,
  badRequest,
  cleanHex,
  cleanName,
  revalidateAttributeStorefront,
} from "@/lib/attributes-admin";

type Params = { params: Promise<{ id: string }> };

/**
 * POST — add values to an attribute.
 * Color attribute: `{ name, hex }` (one value, hex required).
 * Other attributes: `{ name }` or `{ names: string[] }` for quick bulk entry.
 */
export async function POST(request: NextRequest, { params }: Params) {
  const admin = await verifyAdminToken();
  if (!admin) return badRequest("Unauthorized", 401);

  const { id } = await params;
  if (!ID_RE.test(id)) return badRequest("شناسه نامعتبر است");

  const attribute = await prisma.attribute.findUnique({
    where: { id: BigInt(id) },
    include: { values: { select: { name: true } } },
  });
  if (!attribute) return badRequest("ویژگی یافت نشد", 404);

  const body = await request.json().catch(() => ({}));
  const isColor = attribute.code === COLOR_ATTRIBUTE_CODE;

  const rawNames: unknown[] = Array.isArray(body.names) && !isColor ? body.names : [body.name];
  const names: string[] = [];
  for (const raw of rawNames) {
    const name = cleanName(raw);
    if (name && !names.some((n) => n.toLowerCase() === name.toLowerCase())) names.push(name);
  }
  if (names.length === 0) {
    return badRequest("عنوان مقدار الزامی است (حداکثر ۱۰۰ کاراکتر)", 400, { field: "name" });
  }
  if (names.length > 100) return badRequest("حداکثر ۱۰۰ مقدار در هر بار افزودن");

  let hex: string | null = null;
  if (isColor) {
    hex = cleanHex(body.hex);
    if (!hex) return badRequest("کد رنگ معتبر وارد کنید (مثلاً #1C0E05)", 400, { field: "hex" });
  }

  const existing = new Set(attribute.values.map((v) => v.name.toLowerCase()));
  const fresh = names.filter((n) => !existing.has(n.toLowerCase()));
  const skipped = names.filter((n) => existing.has(n.toLowerCase()));
  if (fresh.length === 0) {
    return badRequest(
      skipped.length === 1 ? `مقدار «${skipped[0]}» از قبل وجود دارد` : "همه این مقادیر از قبل وجود دارند",
      409,
      { field: "name" },
    );
  }

  const last = await prisma.attributeValue.aggregate({
    where: { attributeId: attribute.id },
    _max: { sortOrder: true },
  });
  const base = last._max.sortOrder ?? 0;

  const created = await prisma.$transaction(
    fresh.map((name, i) =>
      prisma.attributeValue.create({
        data: { attributeId: attribute.id, name, hex, sortOrder: base + i + 1 },
      }),
    ),
  );

  logActivity({ userType: "admin", userId: admin.id, action: ActivityActions.ATTRIBUTE_VALUE_CREATED, subjectType: "Attribute", subjectId: attribute.id, properties: { attribute: attribute.name, values: fresh }, ipAddress: extractIp(request.headers), userAgent: extractUserAgent(request.headers) });
  revalidateAttributeStorefront();

  const first = created[0];
  return NextResponse.json(
    {
      success: true,
      message:
        created.length === 1 && first
          ? `«${first.name}» اضافه شد`
          : `${created.length.toLocaleString("fa-IR")} مقدار اضافه شد`,
      data: {
        created: created.map((v) => ({
          id: v.id.toString(),
          attributeId: attribute.id.toString(),
          name: v.name,
          hex: v.hex,
          sortOrder: v.sortOrder,
          productCount: 0,
        })),
        skipped,
      },
    },
    { status: 201 },
  );
}

/** PUT — reorder an attribute's values: `{ ids: string[] }`. */
export async function PUT(request: NextRequest, { params }: Params) {
  const admin = await verifyAdminToken();
  if (!admin) return badRequest("Unauthorized", 401);

  const { id } = await params;
  if (!ID_RE.test(id)) return badRequest("شناسه نامعتبر است");
  const attributeId = BigInt(id);

  const body = await request.json().catch(() => ({}));
  const ok = await applyOrder(body.ids, (valueId, sortOrder) =>
    // updateMany: ids of other attributes / deleted values are simply skipped.
    prisma.attributeValue.updateMany({ where: { id: valueId, attributeId }, data: { sortOrder } }),
  );
  if (!ok) return badRequest("ترتیب ارسال‌شده معتبر نیست");

  revalidateAttributeStorefront();
  return NextResponse.json({ success: true, message: "ترتیب مقادیر ذخیره شد" });
}
