import { cn } from "@/lib/utils";

const SIZES = {
  sm: "size-10 text-base",
  md: "size-12 text-lg",
  lg: "size-14 text-xl",
  xl: "size-20 text-3xl",
} as const;

/** Initial-letter avatar with a gold gradient ring. */
export function UserAvatar({
  name,
  size = "md",
  className,
}: {
  name?: string | null;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const initial = name?.trim().charAt(0) || "Z";
  return (
    <span
      aria-hidden
      className={cn(
        "relative grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-gold-light via-gold to-gold-dark p-[2px] shadow-[0_10px_24px_-12px_rgb(160_111_57/0.8)]",
        SIZES[size],
        className,
      )}
    >
      <span className="grid size-full place-items-center rounded-full bg-gradient-to-br from-primary to-[#2b1405] font-black text-gold-light">
        {initial}
      </span>
    </span>
  );
}
