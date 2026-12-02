"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { Check, Heart, ShoppingBag, Star } from "lucide-react";
import { toast } from "sonner";
import { useHydrated } from "@/hooks/use-hydrated";
import {
  defaultOptions,
  getColorAttribute,
  isColorAttribute,
  selectableAttributes,
} from "@/lib/attributes";
import { formatNumber, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/stores/cart-store";
import { useWishlistStore } from "@/stores/wishlist-store";
import type { Product } from "@/types";

const MAX_IMAGES = 4;
const MAX_SWATCHES = 4;
const MAX_SIZES = 5;
const LOW_STOCK = 3;
const IMAGE_SIZES = "(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 300px";

/**
 * Product card — the storefront's most reused component (PRD §14).
 *
 * - Desktop: hovering scrubs through the product photos (segments show
 *   which one), and a glass panel reveals the main option values (e.g. sizes).
 * - Badges for discount / new / bestseller, colour swatches, rating,
 *   honest low-stock hint, wishlist toggle and one-tap add-to-cart (or a
 *   jump to the product page when an option still has to be chosen).
 * - The whole card is one link (stretched title link); the buttons sit
 *   above it, so there are no interactive elements nested in an <a>.
 */
export function ProductCard({
  product,
  className,
}: {
  product: Product;
  className?: string;
}) {
  const titleId = useId();
  const router = useRouter();
  const media = useRef<HTMLDivElement>(null);
  const hydrated = useHydrated();
  const wishlisted = useWishlistStore((s) => s.productIds.includes(product.id));
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  const addItem = useCartStore((s) => s.addItem);

  const [active, setActive] = useState(0);
  const [engaged, setEngaged] = useState(false);
  const [added, setAdded] = useState(false);
  const [heartPop, setHeartPop] = useState(0);

  // Persisted stores only exist on the client — avoid a hydration mismatch.
  const isWishlisted = hydrated && wishlisted;
  const href = `/products/${product.slug}` as Route;

  const images = product.images.filter(Boolean).slice(0, MAX_IMAGES);
  if (images.length === 0) images.push("/images/placeholder.jpg");

  const hasDiscount =
    product.discountPrice != null && product.discountPrice < product.price;
  const finalPrice = hasDiscount ? (product.discountPrice as number) : product.price;
  const percent = hasDiscount
    ? (product.discountPercent ?? (1 - finalPrice / product.price) * 100)
    : 0;

  const isOutOfStock = product.stock <= 0;
  const lowStock = !isOutOfStock && product.stock <= LOW_STOCK;

  const colorValues = getColorAttribute(product)?.values ?? [];
  const swatches = Array.from(
    new Map(
      colorValues.filter((c) => c.hex).map((c) => [(c.hex ?? "").toLowerCase(), c]),
    ).values(),
  );
  // Hover panel shows the first choosable non-color attribute (usually size).
  const mainOption = selectableAttributes(product).find((a) => !isColorAttribute(a));
  const optionValues = (mainOption?.values ?? []).filter((v) => v.available);
  const sizes = optionValues.slice(0, MAX_SIZES);
  const quickOptions = defaultOptions(product);
  const needsChoice = quickOptions === null;

  /* Hover scrub: map the cursor position over the photo to an image (RTL). */
  const onPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || images.length < 2 || !media.current) return;
    const r = media.current.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom) return;
    const fromStart = (r.right - e.clientX) / r.width;
    const next = Math.min(images.length - 1, Math.max(0, Math.floor(fromStart * images.length)));
    if (next !== active) setActive(next);
  };

  const onWishlist = () => {
    toggleWishlist(product.id);
    if (isWishlisted) {
      toast.info("از علاقه‌مندی‌ها حذف شد");
    } else {
      setHeartPop((n) => n + 1);
      toast.success("به علاقه‌مندی‌ها اضافه شد");
    }
  };

  const onQuickAdd = () => {
    if (isOutOfStock) return;
    if (!quickOptions) {
      // A size / color still has to be chosen — finish on the product page.
      router.push(href);
      return;
    }
    addItem({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      image: images[0] ?? "",
      price: product.price,
      discountPrice: product.discountPrice,
      options: quickOptions,
      quantity: 1,
      stock: product.stock,
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
    toast.success("به سبد خرید اضافه شد", {
      action: {
        label: "مشاهده سبد",
        onClick: () => useCartStore.getState().setDrawerOpen(true),
      },
    });
  };

  return (
    <article
      aria-labelledby={titleId}
      onPointerEnter={() => setEngaged(true)}
      onPointerMove={onPointerMove}
      onPointerLeave={() => setActive(0)}
      className={cn(
        "group/card relative flex h-full flex-col rounded-[1.35rem] bg-surface p-1.5 ring-1 ring-border/60 transition-[transform,box-shadow,ring-color] duration-500 ease-out-expo sm:p-2",
        "hover:-translate-y-1 hover:shadow-[0_26px_50px_-28px_rgb(80_41_9/0.45)] hover:ring-gold/55",
        "has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-gold-dark",
        className,
      )}
    >
      {/* ---------- Media ---------- */}
      <div
        ref={media}
        className="relative aspect-[3/4] overflow-hidden rounded-[1.05rem] bg-surface-secondary"
      >
        <div
          className={cn(
            "absolute inset-0 transition-transform duration-[1200ms] ease-out-expo group-hover/card:scale-[1.06]",
            isOutOfStock && "grayscale-[0.7]",
          )}
        >
          {images.map((src, i) =>
            i === 0 || engaged ? (
              <Image
                key={src + i}
                src={src}
                alt={i === 0 ? product.name : ""}
                aria-hidden={i === 0 ? undefined : true}
                fill
                sizes={IMAGE_SIZES}
                className={cn(
                  "object-cover transition-opacity duration-500",
                  i === active ? "opacity-100" : "opacity-0",
                )}
              />
            ) : null,
          )}
        </div>

        {/* Soft bottom shade for the hover panel */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/35 to-transparent opacity-0 transition-opacity duration-500 group-hover/card:opacity-100"
        />

        {/* Badges */}
        <div className="pointer-events-none absolute start-2 top-2 z-[2] flex flex-col items-start gap-1.5 sm:start-2.5 sm:top-2.5">
          {hasDiscount ? (
            <span className="rounded-full bg-gradient-to-l from-[#e2553f] to-destructive px-2 py-0.5 text-[11px] font-black text-white shadow-[0_6px_14px_-6px_rgb(192_57_43/0.8)]">
              {formatPercent(percent)}
            </span>
          ) : null}
          {product.isNew ? (
            <span className="rounded-full bg-gold px-2 py-0.5 text-[10px] font-extrabold text-primary">
              جدید
            </span>
          ) : null}
          {product.isBestseller && !hasDiscount ? (
            <span className="rounded-full bg-primary/85 px-2 py-0.5 text-[10px] font-bold text-primary-foreground backdrop-blur">
              پرفروش
            </span>
          ) : null}
        </div>

        {/* Wishlist */}
        <button
          type="button"
          onClick={onWishlist}
          aria-pressed={isWishlisted}
          aria-label={
            isWishlisted
              ? `حذف ${product.name} از علاقه‌مندی‌ها`
              : `افزودن ${product.name} به علاقه‌مندی‌ها`
          }
          className={cn(
            "absolute end-2 top-2 z-[3] grid size-8 place-items-center rounded-full bg-surface/85 text-text-secondary shadow-soft ring-1 ring-black/5 backdrop-blur-md transition-all duration-300 hover:scale-110 hover:text-destructive focus-visible:ring-2 focus-visible:ring-gold-dark focus-visible:outline-none sm:end-2.5 sm:top-2.5 sm:size-9",
            isWishlisted && "text-destructive",
          )}
        >
          <Heart
            key={heartPop}
            className={cn(
              "size-4",
              isWishlisted && "fill-current",
              heartPop > 0 && isWishlisted && "animate-zivo-heart-pop",
            )}
          />
        </button>

        {/* Out of stock veil */}
        {isOutOfStock ? (
          <div className="pointer-events-none absolute inset-0 z-[2] grid place-items-center bg-surface/30 backdrop-blur-[1px]">
            <span className="rounded-full bg-text/80 px-3 py-1 text-xs font-bold text-surface">
              ناموجود
            </span>
          </div>
        ) : null}

        {/* Hover panel (desktop): photo segments + sizes */}
        {!isOutOfStock && (images.length > 1 || sizes.length > 0) ? (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-2 bottom-2 z-[2] hidden translate-y-3 rounded-2xl bg-surface/80 p-2.5 opacity-0 shadow-soft ring-1 ring-white/40 backdrop-blur-xl transition-all duration-500 ease-out-expo group-hover/card:translate-y-0 group-hover/card:opacity-100 [@media(hover:hover)]:block"
          >
            {images.length > 1 ? (
              <div className="flex gap-1">
                {images.map((_, i) => (
                  <span
                    key={i}
                    className={cn(
                      "h-[3px] flex-1 rounded-full transition-colors duration-300",
                      i === active ? "bg-primary" : "bg-primary/20",
                    )}
                  />
                ))}
              </div>
            ) : null}
            {sizes.length > 0 ? (
              <div className={cn("flex flex-wrap items-center gap-1", images.length > 1 && "mt-2")}>
                {sizes.map((size) => (
                  <span
                    key={size.id}
                    className="min-w-7 rounded-md bg-surface px-1.5 py-0.5 text-center text-[10px] font-bold text-text ring-1 ring-border"
                  >
                    {size.name}
                  </span>
                ))}
                {optionValues.length > sizes.length ? (
                  <span className="text-[10px] font-semibold text-text-muted">
                    +{formatNumber(optionValues.length - sizes.length)}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* ---------- Info ---------- */}
      <div className="flex flex-1 flex-col px-1 pt-3 pb-1 sm:px-1.5">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[11px] font-bold text-gold-dark">
            {product.brandName ?? product.brand}
          </p>
          {product.rating > 0 ? (
            <p className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-surface-secondary/70 px-1.5 py-0.5 text-[10px] font-bold text-text-secondary">
              <Star className="size-3 fill-gold text-gold" aria-hidden />
              {formatNumber(product.rating)}
              <span className="sr-only">از ۵</span>
            </p>
          ) : null}
        </div>

        <h3
          id={titleId}
          className="mt-1 line-clamp-2 text-[13px] leading-6 font-bold text-text transition-colors group-hover/card:text-primary sm:text-sm"
        >
          <Link
            href={href}
            className="outline-none after:absolute after:inset-0 after:z-[1] after:rounded-[1.35rem]"
          >
            {product.name}
          </Link>
        </h3>

        {swatches.length > 0 ? (
          <div className="mt-2 flex items-center gap-1" aria-label={`رنگ‌ها: ${swatches.map((c) => c.name).join("، ")}`}>
            {swatches.slice(0, MAX_SWATCHES).map((c) => (
              <span
                key={c.id}
                title={c.name}
                className={cn(
                  "size-3.5 rounded-full ring-1 ring-black/15 ring-offset-1 ring-offset-surface",
                  !c.available && "opacity-40",
                )}
                style={{ backgroundColor: c.hex ?? undefined }}
              />
            ))}
            {swatches.length > MAX_SWATCHES ? (
              <span className="ms-0.5 text-[10px] font-semibold text-text-muted">
                +{formatNumber(swatches.length - MAX_SWATCHES)}
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="mt-auto flex items-end justify-between gap-2 pt-2.5">
          <div className="min-w-0">
            {hasDiscount ? (
              <p className="text-[11px] leading-4 text-text-muted line-through decoration-destructive/60">
                {formatNumber(product.price)}
              </p>
            ) : null}
            <p
              className={cn(
                "truncate text-[15px] leading-6 font-black sm:text-base",
                hasDiscount ? "text-destructive" : "text-text",
              )}
            >
              {formatNumber(finalPrice)}
              <span className="ms-1 text-[10px] font-medium text-text-muted">تومان</span>
            </p>
            {lowStock ? (
              <p className="mt-0.5 flex items-center gap-1 text-[10px] font-bold text-warning">
                <span className="size-1.5 animate-pulse rounded-full bg-warning" />
                تنها {formatNumber(product.stock)} عدد باقی مانده
              </p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onQuickAdd}
            disabled={isOutOfStock}
            aria-label={
              needsChoice
                ? `انتخاب ${selectableAttributes(product).map((a) => a.name).join(" و ")} و خرید ${product.name}`
                : `افزودن ${product.name} به سبد خرید`
            }
            title={needsChoice ? "انتخاب گزینه‌ها و خرید" : "افزودن به سبد خرید"}
            className={cn(
              "relative z-[3] grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-soft transition-all duration-300 hover:scale-110 hover:bg-gold hover:text-primary focus-visible:ring-2 focus-visible:ring-gold-dark focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none active:scale-95 disabled:cursor-not-allowed disabled:bg-surface-secondary disabled:text-text-muted disabled:hover:scale-100 sm:size-10",
              added && "bg-success text-white hover:bg-success hover:text-white",
            )}
          >
            {added ? (
              <Check className="size-4 animate-zivo-zoom-in" aria-hidden />
            ) : (
              <ShoppingBag className="size-4" aria-hidden />
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
