import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { verifyAdminToken } from "@/lib/auth";
import { logActivity, extractIp, extractUserAgent, ActivityActions } from "@/lib/activity-logger";
import { parseTestimonialInput, serializeTestimonial } from "@/lib/testimonials";
import { ID_RE } from "@/lib/attributes-admin";

type Params = { params: Promise<{ id: string }> };

const fail = (message: string, status: number, field?: string) =>
  NextResponse.json({ success: false, message, ...(field ? { field } : {}) }, { status });

async function find(id: string) {
  if (!ID_RE.test(id)) return null;
  return prisma.testimonial.findUnique({ where: { id: BigInt(id) } });
}

export async function GET(_request: NextRequest, { params }: Params) {
  const admin = await verifyAdminToken();
  if (!admin) return fail("Unauthorized", 401);

  const testimonial = await find((await params).id);
  if (!testimonial) return fail("نظر یافت نشد", 404);
  return NextResponse.json({ success: true, data: serializeTestimonial(testimonial) });
}

/** PATCH — update any field (also used by the quick active toggle). */
export async function PATCH(request: NextRequest, { params }: Params) {
  const admin = await verifyAdminToken();
  if (!admin) return fail("Unauthorized", 401);

  const testimonial = await find((await params).id);
  if (!testimonial) return fail("نظر یافت نشد", 404);

  const body = await request.json().catch(() => ({}));
  const parsed = parseTestimonialInput(body, true);
  if (!parsed.ok) return fail(parsed.message, 400, parsed.field);

  const updated = await prisma.testimonial.update({ where: { id: testimonial.id }, data: parsed.data });

  logActivity({ userType: "admin", userId: admin.id, action: ActivityActions.TESTIMONIAL_UPDATED, subjectType: "Testimonial", subjectId: updated.id, properties: { name: updated.name, fields: Object.keys(parsed.data) }, ipAddress: extractIp(request.headers), userAgent: extractUserAgent(request.headers) });
  revalidatePath("/");

  return NextResponse.json({ success: true, message: "نظر مشتری به‌روزرسانی شد", data: serializeTestimonial(updated) });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  const admin = await verifyAdminToken();
  if (!admin) return fail("Unauthorized", 401);

  const testimonial = await find((await params).id);
  if (!testimonial) return fail("نظر یافت نشد", 404);

  await prisma.testimonial.delete({ where: { id: testimonial.id } });

  logActivity({ userType: "admin", userId: admin.id, action: ActivityActions.TESTIMONIAL_DELETED, subjectType: "Testimonial", subjectId: testimonial.id, properties: { name: testimonial.name }, ipAddress: extractIp(request.headers), userAgent: extractUserAgent(request.headers) });
  revalidatePath("/");

  return NextResponse.json({ success: true, message: "نظر مشتری حذف شد" });
}
