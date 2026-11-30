"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** Hiện khi một trang tải dữ liệu bị lỗi, menu vẫn dùng được */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-4 rounded-2xl border bg-background p-8 text-center">
      <TriangleAlert className="size-14 text-amber-600" />
      <h1 className="text-2xl font-bold">Không tải được trang này</h1>
      <p className="text-base text-muted-foreground">
        Có thể do mạng chập chờn. Bấm “Thử lại”. Nếu vẫn lỗi, hãy báo cho quản trị
        {error.digest ? ` (mã lỗi ${error.digest})` : ""}.
      </p>
      <Button size="xl" onClick={reset}>
        <RotateCcw /> Thử lại
      </Button>
    </div>
  );
}
