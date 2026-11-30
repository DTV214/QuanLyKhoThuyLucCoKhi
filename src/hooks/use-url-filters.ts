"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useTransition } from "react";

/**
 * Bộ lọc lưu trên URL, dùng chung cho Tìm hàng / Lịch sử.
 * `latest` giữ bộ lọc MỚI NHẤT kể cả khi trang chưa chuyển xong, nên hai thay đổi
 * sát nhau (vd đang gõ tìm thì bấm lọc kho) không ghi đè lẫn nhau.
 */
export function useUrlFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const latest = useRef(params.toString());

  useEffect(() => {
    latest.current = params.toString();
  }, [params]);

  const update = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(latest.current);
      for (const [k, v] of Object.entries(patch)) {
        if (v) next.set(k, v);
        else next.delete(k);
      }
      next.delete("so"); // đổi điều kiện → về đầu danh sách
      if (next.toString() === latest.current) return;
      latest.current = next.toString();
      startTransition(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
    },
    [pathname, router],
  );

  return { params, update, pending };
}
