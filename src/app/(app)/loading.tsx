import { Skeleton } from "@/components/ui/skeleton";

/** Bấm menu là hiện ngay khung chờ này, dữ liệu về sau */
export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6" role="status" aria-label="Đang tải trang">
      <div className="space-y-3">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-5 w-4/5 max-w-md" />
      </div>
      <Skeleton className="h-14 w-full rounded-2xl" />
      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-36 w-full rounded-2xl" />
        ))}
      </div>
      <span className="sr-only">Đang tải…</span>
    </div>
  );
}
