import Image from "next/image";
import { Star } from "lucide-react";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Testimonial } from "@/lib/testimonials";

/** Five stars, filled up to `rating` (supports halves visually by rounding). */
export function TestimonialStars({
  rating,
  className,
  tone = "gold",
}: {
  rating: number;
  className?: string;
  tone?: "gold" | "light";
}) {
  const full = Math.round(rating);
  return (
    <span
      role="img"
      aria-label={`امتیاز ${formatNumber(Math.round(rating * 10) / 10)} از ۵`}
      className={cn("inline-flex items-center gap-0.5", className)}
    >
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          aria-hidden
          className={cn(
            "size-4",
            i < full
              ? "fill-gold text-gold"
              : tone === "light"
                ? "fill-white/15 text-white/25"
                : "fill-border text-border",
          )}
        />
      ))}
    </span>
  );
}

/** Customer photo, or the first letter on a gold-ringed espresso disc. */
export function TestimonialAvatar({
  name,
  avatar,
  className,
}: {
  name: string;
  avatar: string | null;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative grid size-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-gold-light via-gold to-gold-dark p-[2px] shadow-[0_10px_22px_-12px_rgb(160_111_57/0.9)]",
        className,
      )}
    >
      {avatar ? (
        <span className="relative size-full overflow-hidden rounded-full bg-surface-secondary">
          <Image src={avatar} alt="" fill sizes="48px" className="object-cover" />
        </span>
      ) : (
        <span className="grid size-full place-items-center rounded-full bg-gradient-to-br from-primary to-[#2b1405] text-base font-black text-gold-light">
          {name.trim().charAt(0) || "Z"}
        </span>
      )}
    </span>
  );
}

/**
 * «نظرات مشتریان» card — shared by the homepage showcase and the admin
 * live preview. Purely presentational.
 */
export function TestimonialCard({
  testimonial,
  className,
}: {
  testimonial: Pick<Testimonial, "name" | "subtitle" | "content" | "rating" | "avatar">;
  className?: string;
}) {
  const { name, subtitle, content, rating, avatar } = testimonial;
  return (
    <figure
      className={cn(
        "group/tm relative flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-surface p-6 ring-1 ring-border/70",
        "shadow-[0_24px_50px_-36px_rgb(80_41_9/0.55)] transition-[box-shadow,transform,ring-color] duration-500 ease-out-expo",
        "hover:-translate-y-1 hover:shadow-[0_30px_60px_-34px_rgb(80_41_9/0.6)] hover:ring-gold/60",
        className,
      )}
    >
      {/* Pointer spotlight (positions come from --tm-x / --tm-y) */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover/tm:opacity-100"
        style={{
          background:
            "radial-gradient(260px circle at var(--tm-x, 50%) var(--tm-y, 0%), rgb(215 172 118 / 0.16), transparent 65%)",
        }}
      />
      {/* Oversized quote mark */}
      <span
        aria-hidden
        className="pointer-events-none absolute -top-7 end-4 font-serif text-[8rem] leading-none text-gold/20 transition-transform duration-700 ease-out-expo select-none group-hover/tm:-translate-y-1 group-hover/tm:rotate-6"
      >
        ”
      </span>

      <TestimonialStars rating={rating} className="relative" />

      <blockquote className="relative mt-4 flex-1">
        <p className="line-clamp-5 text-[14.5px] leading-8 text-text">{content}</p>
      </blockquote>

      <figcaption className="relative mt-5 flex items-center gap-3 border-t border-dashed border-border pt-4">
        <TestimonialAvatar name={name} avatar={avatar} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-extrabold text-text">{name}</span>
          {subtitle ? <span className="block truncate text-xs text-text-muted">{subtitle}</span> : null}
        </span>
      </figcaption>
    </figure>
  );
}
