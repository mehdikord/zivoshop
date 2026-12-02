/**
 * Demo storefront data: Persian category/brand/color names, ~40 products
 * (images, colors, sizes, rich details, reviews), banners, features,
 * demo customers and a coupon.
 *
 * Run AFTER the base seed:  pnpm db:seed && pnpm db:seed:demo
 * Idempotent: products are upserted by slug and their child rows rebuilt;
 * demo banners/features/users are matched by title/mobile and replaced.
 */
import { PrismaClient } from "./generated/prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import bcrypt from "bcryptjs";
import { seedTestimonials } from "./seed-testimonials";
import { getDbConfig } from "../lib/db-config";

const prisma = new PrismaClient({ adapter: new PrismaMariaDb(getDbConfig()) });

/* ------------------------------------------------------------------ */
/* Deterministic pseudo-random (same data on every run)                */
/* ------------------------------------------------------------------ */
let seed = 20261201;
function rand() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
// Callers always pass non-empty lists.
const pick = <T,>(list: readonly T[]): T => list[Math.floor(rand() * list.length)] as T;
const pickN = <T,>(list: readonly T[], n: number): T[] => {
  const copy = [...list];
  const out: T[] = [];
  while (out.length < n && copy.length) out.push(copy.splice(Math.floor(rand() * copy.length), 1)[0] as T);
  return out;
};
const between = (min: number, max: number) => Math.floor(min + rand() * (max - min + 1));
const roundPrice = (v: number) => Math.round(v / 10_000) * 10_000;

/* ------------------------------------------------------------------ */
/* Localized names                                                     */
/* ------------------------------------------------------------------ */
const CATEGORY_FA: Record<string, { name: string; description?: string }> = {
  bra: { name: "سوتین", description: "انواع سوتین فانتزی، اسپرت، کلاسیک و فوم‌دار" },
  "fancy-bra": { name: "سوتین فانتزی" },
  "sports-bra": { name: "سوتین اسپرت" },
  "classic-bra": { name: "سوتین کلاسیک" },
  "padded-bra": { name: "سوتین فوم‌دار" },
  panties: { name: "شورت", description: "شورت‌های نخی، توری و فانتزی برای استفاده‌ی روزمره" },
  "fancy-panties": { name: "شورت فانتزی" },
  "classic-panties": { name: "شورت کلاسیک" },
  thong: { name: "شورت لامبادا" },
  "underwear-set": { name: "ست لباس زیر", description: "ست‌های هماهنگ سوتین و شورت" },
  sleepwear: { name: "لباس خواب", description: "لباس خواب راحت و شیک برای شب‌های آرام" },
  nightgown: { name: "لباس خواب بلند" },
  "pajama-set": { name: "ست راحتی" },
  robe: { name: "رب دوشامبر" },
  "bodysuit-shapewear": { name: "بادی و گن", description: "بادی‌های شیک و گن‌های فرم‌دهنده" },
  bodysuit: { name: "بادی" },
  shapewear: { name: "گن" },
  "night-dress": { name: "لباس شب", description: "لباس‌های مجلسی و شب" },
  accessories: { name: "اکسسوری", description: "جوراب، بند جوراب و چشم‌بند" },
  "garter-belt": { name: "بند جوراب" },
  stockings: { name: "جوراب شلواری" },
  "eye-mask": { name: "چشم‌بند" },
  "plus-size": { name: "سایز بزرگ", description: "طراحی‌شده برای سایزهای بزرگ‌تر" },
  "plus-size-bra": { name: "سوتین سایز بزرگ" },
  "plus-size-panties": { name: "شورت سایز بزرگ" },
};

const BRAND_FA: Record<string, { name: string; description: string }> = {
  zivo: { name: "زیوو", description: "برند اختصاصی زیوو با طراحی‌های لوکس و روزمره" },
  lacy: { name: "لیسی", description: "لباس زیر توری و ظریف" },
  "comfort-plus": { name: "کامفورت پلاس", description: "راحتی در استفاده‌ی روزانه" },
  elegance: { name: "الگانس", description: "لباس خواب لوکس" },
  "active-line": { name: "اکتیو لاین", description: "لباس زیر ورزشی" },
  "soft-touch": { name: "سافت تاچ", description: "پارچه‌های فوق‌العاده نرم" },
};

const COLOR_FA: Record<string, string> = {
  Black: "مشکی",
  White: "سفید",
  Red: "قرمز",
  Pink: "صورتی",
  Cream: "کرم",
  Nude: "کرم‌پوستی",
  Purple: "بنفش",
  Blue: "آبی",
  Green: "سبز",
  Brown: "قهوه‌ای",
};

/* ------------------------------------------------------------------ */
/* Catalog definition (leaf category slug → products)                  */
/* ------------------------------------------------------------------ */
type Def = {
  name: string;
  slug: string;
  price: [number, number];
  images: string[];
  brands: string[];
};

const IMG = (n: string) => `/images/${n}.jpg`;

const CATALOG: Record<string, Def[]> = {
  "fancy-bra": [
    { name: "سوتین توری گلدوزی‌شده", slug: "embroidered-lace-bra", price: [890_000, 1_450_000], images: ["editorial-b", "editorial-pink", "editorial-a"], brands: ["lacy", "zivo"] },
    { name: "سوتین فانتزی بندی", slug: "strappy-fancy-bra", price: [750_000, 1_200_000], images: ["editorial-a", "editorial-red", "editorial-c"], brands: ["zivo"] },
    { name: "سوتین ساتن مخملی", slug: "satin-velvet-bra", price: [980_000, 1_600_000], images: ["editorial-pink", "editorial-b"], brands: ["elegance", "lacy"] },
  ],
  "sports-bra": [
    { name: "سوتین اسپرت ساپورت بالا", slug: "high-support-sports-bra", price: [690_000, 990_000], images: ["editorial-i", "editorial-f", "editorial-h"], brands: ["active-line"] },
    { name: "نیم‌تنه ورزشی بدون درز", slug: "seamless-sports-top", price: [540_000, 820_000], images: ["editorial-f", "editorial-i"], brands: ["active-line", "comfort-plus"] },
    { name: "سوتین اسپرت ضربدری", slug: "cross-back-sports-bra", price: [620_000, 880_000], images: ["editorial-h", "editorial-i"], brands: ["active-line"] },
  ],
  "classic-bra": [
    { name: "سوتین نخی روزمره", slug: "everyday-cotton-bra", price: [420_000, 690_000], images: ["editorial-a", "editorial-white", "editorial-c"], brands: ["comfort-plus", "soft-touch"] },
    { name: "سوتین بدون فنر نرم", slug: "soft-wireless-bra", price: [480_000, 740_000], images: ["editorial-c", "editorial-a"], brands: ["soft-touch"] },
    { name: "سوتین کلاسیک بند پهن", slug: "wide-strap-classic-bra", price: [520_000, 790_000], images: ["editorial-white", "editorial-c"], brands: ["comfort-plus"] },
  ],
  "padded-bra": [
    { name: "سوتین فوم‌دار پوش‌آپ", slug: "push-up-padded-bra", price: [760_000, 1_150_000], images: ["editorial-white", "editorial-b", "editorial-pink"], brands: ["zivo", "lacy"] },
    { name: "سوتین فوم‌دار تی‌شرتی", slug: "t-shirt-padded-bra", price: [640_000, 950_000], images: ["editorial-c", "editorial-white"], brands: ["comfort-plus"] },
  ],
  "fancy-panties": [
    { name: "شورت توری فانتزی", slug: "lace-fancy-panty", price: [260_000, 420_000], images: ["editorial-pink", "editorial-a"], brands: ["lacy"] },
    { name: "شورت فانتزی پاپیون‌دار", slug: "bow-fancy-panty", price: [240_000, 380_000], images: ["editorial-a", "editorial-red"], brands: ["zivo"] },
  ],
  "classic-panties": [
    { name: "شورت نخی پنبه‌ای پک ۳ عددی", slug: "cotton-panty-3-pack", price: [390_000, 590_000], images: ["editorial-d", "editorial-c", "editorial-white"], brands: ["comfort-plus", "soft-touch"] },
    { name: "شورت کمر بلند کلاسیک", slug: "high-waist-classic-panty", price: [220_000, 340_000], images: ["editorial-c", "editorial-d"], brands: ["soft-touch"] },
    { name: "شورت بدون درز لیزری", slug: "laser-cut-seamless-panty", price: [250_000, 360_000], images: ["editorial-d", "editorial-white"], brands: ["comfort-plus"] },
  ],
  thong: [
    { name: "شورت لامبادا توری", slug: "lace-thong", price: [190_000, 310_000], images: ["editorial-b", "editorial-pink"], brands: ["lacy", "zivo"] },
    { name: "شورت لامبادا نخی", slug: "cotton-thong", price: [160_000, 260_000], images: ["editorial-a", "editorial-d"], brands: ["comfort-plus"] },
  ],
  "underwear-set": [
    { name: "ست سوتین و شورت توری", slug: "lace-bra-panty-set", price: [1_250_000, 1_950_000], images: ["editorial-b", "editorial-red", "editorial-pink"], brands: ["lacy", "zivo"] },
    { name: "ست لباس زیر ساتن", slug: "satin-lingerie-set", price: [1_390_000, 2_200_000], images: ["editorial-red", "editorial-f"], brands: ["elegance"] },
    { name: "ست اسپرت بدون درز", slug: "seamless-sport-set", price: [980_000, 1_450_000], images: ["editorial-f", "editorial-h"], brands: ["active-line"] },
    { name: "ست نخی روزمره", slug: "everyday-cotton-set", price: [790_000, 1_150_000], images: ["editorial-h", "editorial-c"], brands: ["comfort-plus"] },
  ],
  nightgown: [
    { name: "لباس خواب ساتن بلند", slug: "long-satin-nightgown", price: [1_450_000, 2_400_000], images: ["editorial-red", "editorial-coat2", "editorial-e"], brands: ["elegance"] },
    { name: "لباس خواب حریر یقه‌هفت", slug: "v-neck-silk-nightgown", price: [1_150_000, 1_850_000], images: ["editorial-e", "editorial-red"], brands: ["elegance", "zivo"] },
  ],
  "pajama-set": [
    { name: "ست راحتی نخی گلدار", slug: "floral-cotton-pajama", price: [890_000, 1_350_000], images: ["editorial-e", "editorial-coat2", "editorial-hat"], brands: ["soft-touch"] },
    { name: "ست شلوار و تاپ ساتن", slug: "satin-cami-pajama", price: [1_190_000, 1_750_000], images: ["editorial-coat2", "editorial-e"], brands: ["elegance"] },
    { name: "ست راحتی مخمل زمستانه", slug: "velvet-winter-pajama", price: [1_290_000, 1_890_000], images: ["editorial-coat", "editorial-hat"], brands: ["soft-touch", "comfort-plus"] },
  ],
  robe: [
    { name: "رب دوشامبر ساتن کیمونویی", slug: "satin-kimono-robe", price: [1_350_000, 2_100_000], images: ["editorial-hat", "editorial-coat"], brands: ["elegance"] },
    { name: "رب دوشامبر حوله‌ای", slug: "terry-bath-robe", price: [990_000, 1_450_000], images: ["editorial-coat", "editorial-coat2"], brands: ["soft-touch"] },
  ],
  bodysuit: [
    { name: "بادی توری آستین‌بلند", slug: "long-sleeve-lace-bodysuit", price: [1_150_000, 1_750_000], images: ["editorial-black", "editorial-j"], brands: ["lacy", "zivo"] },
    { name: "بادی یقه‌گرد نخی", slug: "cotton-crew-bodysuit", price: [690_000, 990_000], images: ["editorial-j", "editorial-black"], brands: ["comfort-plus"] },
  ],
  shapewear: [
    { name: "گن لاغری کمربندی", slug: "waist-cincher-shapewear", price: [850_000, 1_350_000], images: ["editorial-j", "editorial-black"], brands: ["comfort-plus"] },
    { name: "گن بادی فرم‌دهنده", slug: "body-shaper", price: [1_050_000, 1_550_000], images: ["editorial-black", "editorial-j"], brands: ["soft-touch"] },
  ],
  "night-dress": [
    { name: "لباس شب ساتن دکلته", slug: "satin-strapless-night-dress", price: [2_400_000, 3_800_000], images: ["editorial-red", "editorial-f", "editorial-pink"], brands: ["elegance"] },
    { name: "لباس شب حریر بلند", slug: "long-chiffon-night-dress", price: [2_100_000, 3_200_000], images: ["editorial-f", "editorial-red"], brands: ["elegance", "zivo"] },
    { name: "لباس مجلسی کوتاه پولکی", slug: "short-sequin-dress", price: [1_850_000, 2_900_000], images: ["editorial-pink", "editorial-red"], brands: ["zivo"] },
  ],
  "garter-belt": [
    { name: "بند جوراب توری", slug: "lace-garter-belt", price: [320_000, 520_000], images: ["beauty-2", "beauty-1"], brands: ["lacy"] },
  ],
  stockings: [
    { name: "جوراب شلواری ۲۰ دنیر", slug: "20-denier-tights", price: [140_000, 220_000], images: ["beauty-3", "beauty-1"], brands: ["soft-touch"] },
    { name: "جوراب شلواری طرح‌دار", slug: "patterned-tights", price: [180_000, 280_000], images: ["beauty-1", "beauty-3"], brands: ["zivo"] },
  ],
  "eye-mask": [
    { name: "چشم‌بند ساتن خواب", slug: "satin-sleep-mask", price: [120_000, 190_000], images: ["beauty-2", "beauty-3"], brands: ["elegance"] },
  ],
  "plus-size-bra": [
    { name: "سوتین سایز بزرگ فنردار", slug: "plus-size-underwire-bra", price: [690_000, 1_050_000], images: ["editorial-e", "editorial-white"], brands: ["comfort-plus"] },
    { name: "سوتین سایز بزرگ توری", slug: "plus-size-lace-bra", price: [790_000, 1_190_000], images: ["editorial-white", "editorial-e"], brands: ["lacy"] },
  ],
  "plus-size-panties": [
    { name: "شورت سایز بزرگ کمر بلند", slug: "plus-size-high-waist-panty", price: [260_000, 390_000], images: ["editorial-white", "editorial-e"], brands: ["comfort-plus", "soft-touch"] },
  ],
};

const FABRICS = ["پنبه ۹۵٪ و الاستین ۵٪", "ساتن ابریشمی", "توری فرانسوی و ماکرو", "میکروفایبر نرم", "نخ پنبه‌ی ارگانیک", "حریر و ساتن"];
const ORIGINS = ["ایران", "ترکیه", "ایتالیا"];

const REVIEWS = [
  { rating: 5, title: "عالی بود", content: "کیفیت پارچه خیلی خوبه و دقیقاً مثل عکس‌هاست. سایزبندی هم کاملاً درست بود." },
  { rating: 5, title: "خیلی راحته", content: "چند روزه استفاده می‌کنم و اصلاً اذیت نمی‌کنه. حتماً رنگ دیگه‌ش رو هم می‌خرم." },
  { rating: 4, title: "خوب و خوش‌دوخت", content: "دوختش تمیزه و بسته‌بندی شیکی داشت. فقط رنگش یه کم روشن‌تر از عکس بود." },
  { rating: 4, title: "ارزش خرید داره", content: "نسبت به قیمتش واقعاً خوبه. ارسال هم سریع انجام شد." },
  { rating: 5, title: "پیشنهاد می‌کنم", content: "برای بار دوم خرید کردم، کیفیت ثابت و عالیه. پشتیبانی هم خیلی خوب راهنمایی کرد." },
  { rating: 3, title: "متوسط", content: "جنسش خوبه ولی برای من کمی تنگ بود؛ پیشنهاد می‌کنم یک سایز بزرگ‌تر بگیرید." },
  { rating: 5, title: "شیک و لوکس", content: "طراحیش خیلی خاصه و حس خوبی داره. به عنوان هدیه هم عالیه." },
];

const CUSTOMERS = [
  { name: "سارا محمدی", mobile: "09350000001" },
  { name: "نگار رضایی", mobile: "09350000002" },
  { name: "مریم احمدی", mobile: "09350000003" },
  { name: "الهام کریمی", mobile: "09350000004" },
  { name: "فاطمه حسینی", mobile: "09350000005" },
  { name: "زهرا موسوی", mobile: "09350000006" },
];

/* ------------------------------------------------------------------ */

async function localizeBaseData() {
  for (const [slug, fa] of Object.entries(CATEGORY_FA)) {
    await prisma.category.updateMany({
      where: { slug },
      data: { name: fa.name, ...(fa.description ? { description: fa.description } : {}) },
    });
  }
  for (const [slug, fa] of Object.entries(BRAND_FA)) {
    await prisma.brand.updateMany({ where: { slug }, data: fa });
  }
  const colorAttribute = await prisma.attribute.findUnique({ where: { code: "color" } });
  if (colorAttribute) {
    for (const [en, fa] of Object.entries(COLOR_FA)) {
      const exists = await prisma.attributeValue.findFirst({ where: { attributeId: colorAttribute.id, name: fa } });
      if (!exists) {
        await prisma.attributeValue.updateMany({
          where: { attributeId: colorAttribute.id, name: en },
          data: { name: fa },
        });
      }
    }
  }
  console.log("  Categories, brands and colors localized.");
}

async function seedCustomers() {
  const password = await bcrypt.hash("demo1234", 10);
  const users = [];
  for (const c of CUSTOMERS) {
    users.push(
      await prisma.user.upsert({
        where: { mobile: c.mobile },
        update: { name: c.name },
        create: { ...c, password, isActive: true },
      })
    );
  }
  console.log(`  ${users.length} demo customers ensured (password: demo1234).`);
  return users;
}

async function seedProducts(users: { id: bigint }[]) {
  const [categories, brands, colors, sizes] = await Promise.all([
    prisma.category.findMany({ select: { id: true, slug: true } }),
    prisma.brand.findMany({ select: { id: true, slug: true } }),
    prisma.attributeValue.findMany({ where: { attribute: { code: "color" } }, select: { id: true } }),
    prisma.attributeValue.findMany({
      where: { attribute: { name: "سایز" } },
      select: { id: true, name: true },
      orderBy: { sortOrder: "asc" },
    }),
  ]);
  const catBySlug = new Map(categories.map((c) => [c.slug, c.id]));
  const brandBySlug = new Map(brands.map((b) => [b.slug, b.id]));

  const total = Object.values(CATALOG).flat().length;
  let index = 0;

  for (const [catSlug, defs] of Object.entries(CATALOG)) {
    const categoryId = catBySlug.get(catSlug);
    if (!categoryId) {
      console.warn(`  ! category "${catSlug}" not found, skipping`);
      continue;
    }

    for (const def of defs) {
      index++;
      const brandId = brandBySlug.get(pick(def.brands));
      if (!brandId) continue;

      const price = roundPrice(between(def.price[0], def.price[1]));
      const onSale = rand() < 0.45;
      const discountPercent = onSale ? pick([10, 15, 20, 25, 30, 40]) : null;
      const discountPrice = discountPercent ? roundPrice(price * (1 - discountPercent / 100)) : null;
      const isNew = index > total - 12;
      const isBestseller = rand() < 0.3;
      const catName = CATEGORY_FA[catSlug]?.name ?? "";
      // Older products first so "newest" ordering is meaningful.
      const createdAt = new Date(Date.now() - (total - index) * 36 * 3600 * 1000);

      const description = `${def.name} از مجموعه‌ی ${catName} زیوو؛ طراحی‌شده برای راحتی در تمام طول روز با دوخت تمیز و پارچه‌ای لطیف. مناسب استفاده‌ی روزمره و مناسبت‌های خاص.`;

      const product = await prisma.product.upsert({
        where: { slug: def.slug },
        update: {},
        create: {
          name: def.name,
          slug: def.slug,
          categoryId,
          brandId,
          description,
          price: BigInt(price),
          createdAt,
        },
      });

      // Rebuild children so re-running stays consistent.
      await Promise.all([
        prisma.productImage.deleteMany({ where: { productId: product.id } }),
        prisma.productAttributeValue.deleteMany({ where: { productId: product.id } }),
        prisma.productDetail.deleteMany({ where: { productId: product.id } }),
        prisma.review.deleteMany({ where: { productId: product.id } }),
      ]);

      const images = def.images.map(IMG);
      await prisma.productImage.createMany({
        data: images.map((path, i) => ({ productId: product.id, path, alt: def.name, sortOrder: i })),
      });

      await prisma.productAttributeValue.createMany({
        data: pickN(colors, between(2, 4)).map((c) => ({
          productId: product.id,
          attributeValueId: c.id,
        })),
      });

      const sizeSet = catSlug.startsWith("plus-size") ? sizes.slice(-3) : catSlug === "eye-mask" ? sizes.slice(2, 3) : sizes.slice(0, Math.min(sizes.length, 5));
      const sizeRows = sizeSet.map((s) => ({ valueId: s.id, stock: rand() < 0.12 ? 0 : between(2, 25) }));
      await prisma.productAttributeValue.createMany({
        data: sizeRows.map((s) => ({
          productId: product.id,
          attributeValueId: s.valueId,
          isAvailable: s.stock > 0,
        })),
      });
      const stock = sizeRows.reduce((n, s) => n + s.stock, 0);

      const fabric = pick(FABRICS);
      await prisma.productDetail.createMany({
        data: [
          { productId: product.id, type: "heading", content: "معرفی محصول", sortOrder: 0 },
          { productId: product.id, type: "text", content: description, sortOrder: 1 },
          {
            productId: product.id,
            type: "list",
            content: JSON.stringify([
              `جنس: ${fabric}`,
              "دوخت تمیز و بدون آزار پوست",
              "قابل شستشو با ماشین در دمای ۳۰ درجه",
              "بسته‌بندی شیک مناسب هدیه",
            ]),
            sortOrder: 2,
          },
          {
            productId: product.id,
            type: "table",
            content: JSON.stringify({
              headers: ["ویژگی", "مقدار"],
              rows: [
                ["جنس", fabric],
                ["کشور سازنده", pick(ORIGINS)],
                ["سایزها", sizeSet.map((s) => s.name).join("، ")],
                ["نحوه‌ی نگهداری", "شستشو با آب سرد، اتو با حرارت کم"],
              ],
            }),
            sortOrder: 3,
          },
        ],
      });

      const reviewPicks = pickN(REVIEWS, between(0, 5));
      const reviewers = pickN(users, reviewPicks.length);
      for (const [i, review] of reviewPicks.entries()) {
        const reviewer = reviewers[i];
        if (!reviewer) break;
        await prisma.review.create({
          data: {
            productId: product.id,
            userId: reviewer.id,
            ...review,
            verifiedPurchase: rand() < 0.7,
            isApproved: true,
            createdAt: new Date(createdAt.getTime() + between(1, 20) * 86400 * 1000),
          },
        });
      }
      const rating = reviewPicks.length
        ? reviewPicks.reduce((n, r) => n + r.rating, 0) / reviewPicks.length
        : 0;

      await prisma.product.update({
        where: { id: product.id },
        data: {
          name: def.name,
          categoryId,
          brandId,
          description,
          price: BigInt(price),
          discountPrice: discountPrice !== null ? BigInt(discountPrice) : null,
          discountPercent,
          stock,
          rating: rating.toFixed(2),
          reviewCount: reviewPicks.length,
          status: "active",
          isNew,
          isBestseller,
          sortOrder: index,
          createdAt,
          seoTitle: `${def.name} | زیوو`,
          seoDescription: description.slice(0, 150),
        },
      });
    }
  }
  console.log(`  ${index} products seeded with images, colors, sizes, details and reviews.`);
}

const BANNERS = [
  { position: "hero", align: "start", eyebrow: "کالکشن جدید ۱۴۰۵", title: "ظرافت در هر جزئیات", subtitle: "جدیدترین ست‌های توری و ساتن با طراحی اختصاصی زیوو", ctaLabel: "مشاهده کالکشن", href: "/products?sort=newest", image: IMG("editorial-b") },
  { position: "hero", align: "start", eyebrow: "لباس خواب", title: "شب‌هایی به نرمی ساتن", subtitle: "لباس خواب‌ها و ست‌های راحتی برای آرامش واقعی", ctaLabel: "خرید لباس خواب", href: "/products?category=sleepwear", image: IMG("editorial-coat2") },
  { position: "hero", align: "center", eyebrow: "فروش ویژه", title: "تا ۴۰٪ تخفیف", subtitle: "منتخبی از محبوب‌ترین محصولات با قیمت استثنایی", ctaLabel: "مشاهده تخفیف‌ها", href: "/products?onSale=true", image: IMG("editorial-red") },
  { position: "sidebar", align: "center", eyebrow: "اسپرت", title: "راحتی در حرکت", subtitle: "سوتین‌ها و ست‌های اسپرت", ctaLabel: "خرید", href: "/products?category=sports-bra", image: IMG("editorial-i") },
  { position: "sidebar", align: "center", eyebrow: "اکسسوری", title: "جزئیاتی که فرق می‌سازند", subtitle: "جوراب و بند جوراب", ctaLabel: "خرید", href: "/products?category=accessories", image: IMG("beauty-1") },
  { position: "campaign", align: "start", eyebrow: "کمپین پاییز", title: "کالکشن ساتن و ابریشم", subtitle: "لطافتی که هر روز حسش می‌کنید", ctaLabel: "کشف کنید", href: "/products?category=night-dress", image: IMG("editorial-f") },
  { position: "campaign", align: "start", eyebrow: "سایز بزرگ", title: "زیبایی در هر سایزی", subtitle: "طراحی‌های راحت و فرم‌دهنده برای سایزهای بزرگ", ctaLabel: "مشاهده", href: "/products?category=plus-size", image: IMG("editorial-e") },
  { position: "special_offer", align: "start", eyebrow: "پیشنهاد ویژه‌ی این هفته", title: "۲۰٪ تخفیف ست‌های لباس زیر", subtitle: "با کد ZIVO20 روی همه‌ی ست‌ها تخفیف بگیرید. فقط تا پایان هفته.", ctaLabel: "خرید ست‌ها", href: "/products?category=underwear-set", image: IMG("editorial-pink") },
] as const;

const FEATURES = [
  { title: "ارسال سریع", description: "ارسال به سراسر کشور در کمتر از ۷۲ ساعت", icon: "truck" },
  { title: "ضمانت اصالت", description: "تضمین کیفیت و اصالت تمام کالاها", icon: "award" },
  { title: "۷ روز مرجوعی", description: "امکان بازگشت کالا تا ۷ روز", icon: "rotate-ccw" },
  { title: "بسته‌بندی محرمانه", description: "بسته‌بندی شیک و بدون نشان محتوا", icon: "gift" },
];

async function seedMarketing() {
  await prisma.banner.deleteMany({ where: { title: { in: BANNERS.map((b) => b.title) } } });
  await prisma.banner.createMany({
    data: BANNERS.map((b, i) => ({ ...b, sortOrder: i, isActive: true })),
  });
  await prisma.feature.deleteMany({ where: { title: { in: FEATURES.map((f) => f.title) } } });
  await prisma.feature.createMany({
    data: FEATURES.map((f, i) => ({ ...f, sortOrder: i, isActive: true })),
  });
  await prisma.coupon.upsert({
    where: { code: "ZIVO20" },
    update: {},
    create: {
      code: "ZIVO20",
      type: "percent",
      value: BigInt(20),
      minOrderAmount: BigInt(1_000_000),
      maxUses: 500,
      isActive: true,
      expiresAt: new Date(Date.now() + 90 * 86400 * 1000),
    },
  });
  console.log(`  ${BANNERS.length} banners, ${FEATURES.length} features and coupon ZIVO20 ensured.`);
}

async function main() {
  console.log("Seeding demo storefront data...");
  await localizeBaseData();
  const users = await seedCustomers();
  await seedProducts(users);
  await seedMarketing();
  await seedTestimonials(prisma);
  console.log("\nDemo seed completed successfully!");
}

main()
  .catch((e) => {
    console.error("Demo seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
