import { Skeleton } from "@/components/ui/skeleton";

export function LoadingSkeleton() {
  return (
    <div className="flex flex-col gap-5 pt-2" aria-busy="true" aria-label="변환 중">
      <div className="flex flex-col gap-2.5 border-b pb-5">
        <Skeleton className="h-3.5 w-56" />
        <Skeleton className="h-8 w-4/5" />
        <Skeleton className="h-3.5 w-72 max-w-4/5" />
      </div>
      <div className="grid gap-8 min-[861px]:grid-cols-[minmax(0,1fr)_288px]">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-[94%]" />
          <Skeleton className="h-3.5 w-[97%]" />
          <Skeleton className="h-3.5 w-[58%]" />
          <Skeleton className="mt-3.5 h-5 w-2/5" />
          <Skeleton className="h-3.5 w-[92%]" />
          <Skeleton className="h-3.5 w-[85%]" />
        </div>
        <div className="flex flex-col gap-4 rounded-xl border p-4 max-[860px]:order-first">
          <div className="grid grid-cols-2 gap-2">
            <Skeleton className="h-8" />
            <Skeleton className="h-8" />
          </div>
          <Skeleton className="h-3.5 w-3/5" />
          <Skeleton className="h-16" />
          <Skeleton className="h-9" />
          <Skeleton className="h-9" />
        </div>
      </div>
    </div>
  );
}
