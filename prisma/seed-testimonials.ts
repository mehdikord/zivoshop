/**
 * Sample «نظرات مشتریان» for the homepage. Idempotent: rows are matched by
 * name + content, so running it again never duplicates. Used by
 * seed-demo.ts and runnable on its own: `tsx prisma/seed-testimonials.ts`.
 */
import type { PrismaClient } from "./generated/prisma/client";

export const DEMO_TESTIMONIALS = [
  {
    name: "سارا محمدی",
    subtitle: "خریدار ست توری · تهران",
    content: "کیفیت پارچه و دوخت واقعاً عالیه و دقیقاً همون چیزی بود که توی عکس‌ها دیدم. بسته‌بندی هم خیلی شیک و تمیز بود، حس یه هدیه رو داشت.",
    rating: 5,
  },
  {
    name: "مریم کریمی",
    subtitle: "خریدار لباس خواب ساتن",
    content: "سفارشم دو روزه رسید و سایزبندی کاملاً درست بود. جنس ساتنش نرم و خنکه و بعد از چند بار شستشو هم رنگش تغییری نکرده.",
    rating: 5,
  },
  {
    name: "نگار احمدی",
    subtitle: "مشتری همیشگی · شیراز",
    content: "سومین باره که از زیوو خرید می‌کنم و هر بار راضی‌تر از قبل. پشتیبانی برای انتخاب سایز خیلی صبورانه راهنماییم کرد.",
    rating: 5,
  },
  {
    name: "الهام رضایی",
    subtitle: "خریدار سوتین فنردار",
    content: "بالاخره سوتینی پیدا کردم که هم فرم‌دهنده‌ست و هم کل روز اذیت نمی‌کنه. قیمتش هم نسبت به کیفیتش منصفانه‌ست.",
    rating: 4,
  },
  {
    name: "زهرا موسوی",
    subtitle: "خریدار ست هدیه · اصفهان",
    content: "برای هدیه تولد خریدم و طرف مقابلم عاشقش شد! کارت تبریک کوچیکی که داخل بسته گذاشته بودن خیلی به دلم نشست.",
    rating: 5,
  },
  {
    name: "فاطمه حسینی",
    subtitle: "خریدار شورت نخی",
    content: "جنس نخی و لطیف، دوخت تمیز و بدون درز اذیت‌کننده. برای استفاده روزمره بهترین انتخابی بود که تا حالا داشتم.",
    rating: 5,
  },
  {
    name: "نازنین جعفری",
    subtitle: "خریدار لباس شب",
    content: "طراحی خیلی خاص و لوکسی داره. فقط ارسالش یک روز بیشتر از چیزی که فکر می‌کردم طول کشید، ولی ارزشش رو داشت.",
    rating: 4,
  },
  {
    name: "آیدا صالحی",
    subtitle: "مشتری از مشهد",
    content: "مرجوع کردن سایز خیلی راحت انجام شد و سایز جدید سریع برام ارسال شد. همین خیال راحت باعث میشه باز هم از اینجا خرید کنم.",
    rating: 5,
  },
] as const;

export async function seedTestimonials(prisma: PrismaClient) {
  let created = 0;
  for (const [index, t] of DEMO_TESTIMONIALS.entries()) {
    const exists = await prisma.testimonial.findFirst({ where: { name: t.name, content: t.content } });
    if (exists) continue;
    await prisma.testimonial.create({ data: { ...t, isActive: true, sortOrder: index + 1 } });
    created++;
  }
  console.log(`  ${created} demo testimonials added (${DEMO_TESTIMONIALS.length - created} already present).`);
}

// Allow `tsx prisma/seed-testimonials.ts`.
if (process.argv[1]?.replace(/\\/g, "/").endsWith("prisma/seed-testimonials.ts")) {
  void (async () => {
    const { PrismaClient } = await import("./generated/prisma/client");
    const { PrismaMariaDb } = await import("@prisma/adapter-mariadb");
    const { getDbConfig } = await import("../lib/db-config");
    const prisma = new PrismaClient({ adapter: new PrismaMariaDb(getDbConfig()) });
    try {
      await seedTestimonials(prisma);
    } finally {
      await prisma.$disconnect();
    }
  })();
}
