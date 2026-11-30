import { Skeleton } from "@/components/ui/skeleton";

/** Khung chờ khi danh sách hàng đang tải */
export function ResultsSkeleton() {
  return (
    <div className="grid gap-3 lg:grid-cols-2" role="status" aria-label="Đang tải danh sách hàng">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex gap-4 rounded-2xl border bg-background p-4">
          <Skeleton className="size-20 shrink-0 rounded-xl sm:size-28" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-6 w-4/5" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-6 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
