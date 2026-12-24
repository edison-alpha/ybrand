import { BackLink } from "@/components/shell/back-link";
import { Page } from "@/components/shell/page";
import { Skeleton } from "@/components/ui/skeleton";

/** Shown the moment a brand is tapped, so a slow connection never feels like a tap that missed. */
export default function BrandLoading() {
  return (
    <Page
      hero={
        <div role="status" aria-label="Loading">
          <BackLink className="bg-s2" />
          <div className="flex flex-col items-center gap-4 lg:mt-3 lg:flex-row lg:gap-8">
            <Skeleton className="size-32 rounded-full! lg:size-38" />
            <div className="grid justify-items-center gap-3 lg:justify-items-start">
              <Skeleton className="h-7 w-36" />
              <Skeleton className="h-14 w-52" />
              <Skeleton className="h-5 w-40" />
            </div>
          </div>
        </div>
      }
    >
      <Skeleton className="h-68 w-full rounded-[32px]! lg:h-100 lg:w-[calc(100%-416px)]" />
    </Page>
  );
}
