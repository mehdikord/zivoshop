import { Skeleton } from "@/components/ui/skeleton";
import { ProductGridSkeleton } from "@/components/product/product-grid-skeleton";

/** Loading placeholders sized to the account pages' real layouts. */

const CARD = "rounded-[1.6rem] bg-surface ring-1 ring-border/60";

export function AccountDashboardSkeleton() {
  return (
    <div className="space-y-6" aria-hidden>
      <Skeleton className="h-52 w-full rounded-[1.8rem]" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={`${CARD} space-y-4 p-4 sm:p-5`}>
            <Skeleton className="size-11 rounded-2xl" />
            <Skeleton className="h-7 w-14 rounded-lg" />
            <Skeleton className="h-3.5 w-24 rounded-full" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className={`${CARD} space-y-3 p-5 xl:col-span-2`}>
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-56 w-full rounded-[1.6rem]" />
      </div>
    </div>
  );
}

export function AccountOrdersSkeleton() {
  return (
    <div className="space-y-5" aria-hidden>
      <div className="flex gap-2 overflow-hidden">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-24 shrink-0 rounded-full" />
        ))}
      </div>
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className={`${CARD} space-y-4 p-5`}>
          <div className="flex items-center justify-between">
            <Skeleton className="h-11 w-40 rounded-2xl" />
            <Skeleton className="h-7 w-28 rounded-full" />
          </div>
          <div className="flex gap-2">
            {Array.from({ length: 3 }).map((_, j) => (
              <Skeleton key={j} className="size-16 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-10 w-full rounded-2xl" />
        </div>
      ))}
    </div>
  );
}

export function AccountAddressesSkeleton() {
  return (
    <div className="space-y-5" aria-hidden>
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-32 rounded-full" />
        <Skeleton className="h-11 w-36 rounded-2xl" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className={`${CARD} space-y-4 p-5`}>
            <Skeleton className="h-11 w-44 rounded-2xl" />
            <Skeleton className="h-4 w-full rounded-full" />
            <Skeleton className="h-4 w-3/4 rounded-full" />
            <Skeleton className="h-10 w-full rounded-2xl" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AccountWishlistSkeleton() {
  return (
    <div className="space-y-5" aria-hidden>
      <Skeleton className="h-5 w-40 rounded-full" />
      <ProductGridSkeleton
        count={6}
        gridClassName="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3"
      />
    </div>
  );
}

export function AccountShellSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6" aria-hidden>
      <Skeleton className="h-4 w-48 rounded-full" />
      <Skeleton className="mt-4 h-9 w-56 rounded-xl" />
      <div className="mt-8 flex flex-col gap-8 lg:flex-row">
        <div className="hidden w-72 shrink-0 space-y-4 lg:block">
          <Skeleton className="h-48 w-full rounded-[1.8rem]" />
          <Skeleton className="h-72 w-full rounded-[1.6rem]" />
        </div>
        <div className="min-w-0 flex-1">
          <AccountDashboardSkeleton />
        </div>
      </div>
    </div>
  );
}
