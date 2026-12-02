import { prisma } from "@/lib/prisma";

/** Homepage «نظرات مشتریان» item. */
export type Testimonial = {
  id: string;
  name: string;
  subtitle: string | null;
  content: string;
  rating: number;
  avatar: string | null;
};

export type AdminTestimonial = Testimonial & {
  isActive: boolean;
  sortOrder: number;
  createdAt: string | null;
  updatedAt: string | null;
};

export const TESTIMONIAL_LIMITS = {
  name: 255,
  subtitle: 255,
  content: 1000,
  avatar: 500,
} as const;

type Row = {
  id: bigint;
  name: string;
  subtitle: string | null;
  content: string;
  rating: number;
  avatar: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date | null;
  updatedAt: Date | null;
};

export function serializeTestimonial(t: Row): AdminTestimonial {
  return {
    id: t.id.toString(),
    name: t.name,
    subtitle: t.subtitle,
    content: t.content,
    rating: t.rating,
    avatar: t.avatar,
    isActive: t.isActive,
    sortOrder: t.sortOrder,
    createdAt: t.createdAt?.toISOString() ?? null,
    updatedAt: t.updatedAt?.toISOString() ?? null,
  };
}

/** Active testimonials for the storefront, in admin order. */
export async function getActiveTestimonials(limit = 24): Promise<Testimonial[]> {
  const rows = await prisma.testimonial.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { id: "desc" }],
    take: limit,
  });
  return rows.map((t) => ({
    id: t.id.toString(),
    name: t.name,
    subtitle: t.subtitle,
    content: t.content,
    rating: t.rating,
    avatar: t.avatar,
  }));
}

/**
 * Validate an admin payload. `partial` allows PATCH bodies that only carry
 * some fields. Returns the clean data or the first error (with its field).
 */
export function parseTestimonialInput(
  body: Record<string, unknown>,
  partial = false,
):
  | { ok: true; data: Partial<Omit<Row, "id" | "createdAt" | "updatedAt">> }
  | { ok: false; field: string; message: string } {
  const data: Partial<Omit<Row, "id" | "createdAt" | "updatedAt">> = {};
  const text = (v: unknown) => (typeof v === "string" ? v.replace(/[ \t]+/g, " ").trim() : "");

  if (!partial || body.name !== undefined) {
    const name = text(body.name);
    if (!name) return { ok: false, field: "name", message: "نام مشتری الزامی است" };
    if (name.length > TESTIMONIAL_LIMITS.name) return { ok: false, field: "name", message: "نام بیش از حد طولانی است" };
    data.name = name;
  }
  if (!partial || body.content !== undefined) {
    const content = typeof body.content === "string" ? body.content.trim() : "";
    if (content.length < 5) return { ok: false, field: "content", message: "متن نظر را وارد کنید (حداقل ۵ کاراکتر)" };
    if (content.length > TESTIMONIAL_LIMITS.content) {
      return { ok: false, field: "content", message: "متن نظر حداکثر ۱۰۰۰ کاراکتر است" };
    }
    data.content = content;
  }
  if (body.subtitle !== undefined) {
    const subtitle = text(body.subtitle);
    if (subtitle.length > TESTIMONIAL_LIMITS.subtitle) {
      return { ok: false, field: "subtitle", message: "توضیح کوتاه بیش از حد طولانی است" };
    }
    data.subtitle = subtitle || null;
  }
  if (body.avatar !== undefined) {
    const avatar = text(body.avatar);
    if (avatar && (!avatar.startsWith("/") || avatar.length > TESTIMONIAL_LIMITS.avatar)) {
      return { ok: false, field: "avatar", message: "تصویر انتخاب‌شده معتبر نیست" };
    }
    data.avatar = avatar || null;
  }
  if (body.rating !== undefined) {
    const rating = Number(body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return { ok: false, field: "rating", message: "امتیاز باید بین ۱ تا ۵ باشد" };
    }
    data.rating = rating;
  }
  if (body.isActive !== undefined) data.isActive = body.isActive === true;
  if (body.sortOrder !== undefined) {
    const sortOrder = Number(body.sortOrder);
    if (!Number.isFinite(sortOrder)) return { ok: false, field: "sortOrder", message: "ترتیب نمایش معتبر نیست" };
    data.sortOrder = Math.max(0, Math.min(100000, Math.round(sortOrder)));
  }
  return { ok: true, data };
}
