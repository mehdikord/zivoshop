import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Skeleton grid matching the product cards (PRD §40). */
export function ProductGridSkeleton({
  count = 8,
  className,
  gridClassName,
}: {
  count?: number;
  className?: string;
  gridClassName?: string;
}) {
  const grid = gridClassName ?? "grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4";
  return (
    <div className={cn(grid, className)} aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-[1.35rem] bg-surface p-1.5 ring-1 ring-border/60 sm:p-2"
        >
          <Skeleton className="aspect-[3/4] w-full rounded-[1.05rem]" />
          <div className="space-y-2 px-1 pt-3 pb-1 sm:px-1.5">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-3 w-14 rounded-full" />
              <Skeleton className="h-3 w-8 rounded-full" />
            </div>
            <Skeleton className="h-4 w-4/5 rounded-full" />
            <div className="flex gap-1">
              <Skeleton className="size-3.5 rounded-full" />
              <Skeleton className="size-3.5 rounded-full" />
              <Skeleton className="size-3.5 rounded-full" />
            </div>
            <div className="flex items-end justify-between pt-1">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="size-9 rounded-full sm:size-10" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
