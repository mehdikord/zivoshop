import { cn } from "@/lib/utils";

/**
 * Splits a heading into words, each inside an overflow mask, so GSAP can
 * raise them one by one (`[data-word]`). Split by word only — splitting
 * Persian text by character would break letter joining.
 */
export function MaskedWords({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const words = text.split(" ");
  return words.map((word, i) => (
    <span key={i} className="inline-block overflow-hidden pb-[0.14em] align-bottom">
      <span data-word className={cn("inline-block", className)}>
        {word}
        {i < words.length - 1 ? " " : null}
      </span>
    </span>
  ));
}
