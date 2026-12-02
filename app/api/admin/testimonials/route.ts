import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { verifyAdminToken } from "@/lib/auth";
import { logActivity, extractIp, extractUserAgent, ActivityActions } from "@/lib/activity-logger";
import { parseTestimonialInput, serializeTestimonial } from "@/lib/testimonials";
import { ID_RE, applyOrder } from "@/lib/attributes-admin";

const unauthorized = () => NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });

/** GET — testimonials for the admin list (search + status filter + stats). */
export async function GET(request: NextRequest) {
  const admin = await verifyAdminToken();
  if (!admin) return unauthorized();

  const { searchParams } = new URL(request.url);
  const search = (searchParams.get("search") ?? "").trim();
  const status = searchParams.get("status") ?? "";

  const where: Record<string, unknown> = {};
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { subtitle: { contains: search } },
      { content: { contains: search } },
    ];
  }
  if (status === "active") where.isActive = true;
  else if (status === "inactive") where.isActive = false;

  const [rows, total, active, ratingAgg] = await Promise.all([
    prisma.testimonial.findMany({ where, orderBy: [{ sortOrder: "asc" }, { id: "desc" }], take: 500 }),
    prisma.testimonial.count(),
    prisma.testimonial.count({ where: { isActive: true } }),
    prisma.testimonial.aggregate({ where: { isActive: true }, _avg: { rating: true } }),
  ]);

  return NextResponse.json({
    success: true,
    data: rows.map(serializeTestimonial),
    meta: {
      total,
      active,
      inactive: total - active,
      averageRating: ratingAgg._avg.rating ? Number(ratingAgg._avg.rating.toFixed(1)) : 0,
    },
  });
}

/** POST — create a testimonial. */
export async function POST(request: NextRequest) {
  const admin = await verifyAdminToken();
  if (!admin) return unauthorized();

  const body = await request.json().catch(() => ({}));
  const parsed = parseTestimonialInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ success: false, message: parsed.message, field: parsed.field }, { status: 400 });
  }

  // New testimonials go to the end unless an order was given.
  let sortOrder = parsed.data.sortOrder;
  if (sortOrder === undefined) {
    const last = await prisma.testimonial.aggregate({ _max: { sortOrder: true } });
    sortOrder = (last._max.sortOrder ?? 0) + 1;
  }

  const created = await prisma.testimonial.create({
    data: {
      name: parsed.data.name!,
      content: parsed.data.content!,
      subtitle: parsed.data.subtitle ?? null,
      avatar: parsed.data.avatar ?? null,
      rating: parsed.data.rating ?? 5,
      isActive: parsed.data.isActive ?? true,
      sortOrder,
    },
  });

  logActivity({ userType: "admin", userId: admin.id, action: ActivityActions.TESTIMONIAL_CREATED, subjectType: "Testimonial", subjectId: created.id, properties: { name: created.name }, ipAddress: extractIp(request.headers), userAgent: extractUserAgent(request.headers) });
  revalidatePath("/");

  return NextResponse.json(
    { success: true, message: "نظر مشتری اضافه شد", data: serializeTestimonial(created) },
    { status: 201 },
  );
}

/** PUT — reorder: `{ ids: string[] }` in display order. */
export async function PUT(request: NextRequest) {
  const admin = await verifyAdminToken();
  if (!admin) return unauthorized();

  const body = await request.json().catch(() => ({}));
  const ok =
    Array.isArray(body.ids) &&
    body.ids.every((id: unknown) => ID_RE.test(String(id))) &&
    (await applyOrder(body.ids, (id, sortOrder) =>
      // updateMany: an id deleted meanwhile is skipped instead of failing the batch.
      prisma.testimonial.updateMany({ where: { id }, data: { sortOrder } }),
    ));
  if (!ok) return NextResponse.json({ success: false, message: "ترتیب ارسال‌شده معتبر نیست" }, { status: 400 });

  revalidatePath("/");
  return NextResponse.json({ success: true, message: "ترتیب نمایش ذخیره شد" });
}
