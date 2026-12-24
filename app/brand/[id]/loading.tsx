import { BackLink } from "@/components/shell/back-link";
import { Skeleton } from "@/components/ui/skeleton";

/** Shown the moment a brand is tapped, so a slow connection never feels like a tap that missed. */
export default function BrandLoading() {
  return (
    <main className="mx-auto max-w-160 px-4 lg:max-w-292 lg:px-8 lg:pt-6" role="status" aria-label="Loading">
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_392px] lg:gap-6">
        <div className="-mx-4 rounded-b-[40px] bg-s1 px-5 pt-[max(14px,env(safe-area-inset-top))] pb-5 sm:mx-0 sm:mt-4 sm:rounded-[40px] lg:mt-0 lg:p-8">
          <BackLink className="glass-clear" />
          <div className="mt-4 mb-5 flex items-center gap-3.5">
            <Skeleton className="size-16 rounded-full" />
            <Skeleton className="h-7 w-36" />
          </div>
          <Skeleton className="h-13 w-48" />
          <Skeleton className="mt-6 h-68 w-full rounded-3xl lg:h-88" />
        </div>
        <Skeleton className="hidden h-120 rounded-[28px] lg:block" />
      </div>
    </main>
  );
}
