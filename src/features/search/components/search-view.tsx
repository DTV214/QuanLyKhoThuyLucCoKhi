"use client";

import { RotateCw, SearchX } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useCatalog, useSearch } from "@/lib/catalog/hooks";
import { readFilters, type FilterKey } from "@/lib/catalog/types";
import { ProductCard } from "./product-card";
import { ResultsSkeleton } from "./results-skeleton";
import { SearchFilters } from "./search-filters";

const PAGE = 30;

/**
 * Tìm hàng: chữ đang gõ nằm trong trang (hiện ngay), URL chỉ ghi lại sau khi ngừng gõ
 * bằng history.replaceState nên KHÔNG gọi máy chủ. Bấm Back hay gửi link vẫn đúng bộ lọc.
 */
export function SearchView({ canEdit }: { canEdit: boolean }) {
  const params = useSearchParams();
  const { options } = useCatalog();
  const urlQuery = params.get("q") ?? "";
  const [q, setQ] = useState(urlQuery);
  const written = useRef(urlQuery); // chữ trang này vừa ghi lên URL
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const writeUrl = useCallback((patch: Partial<Record<FilterKey | "q" | "so", string | null>>) => {
    const next = new URLSearchParams(window.location.search); // luôn lấy URL mới nhất
    next.delete("loi");
    if (!("so" in patch)) next.delete("so"); // đổi điều kiện → về đầu danh sách
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const search = next.toString();
    if (`?${search}` === (window.location.search || "?")) return;
    window.history.replaceState(null, "", search ? `?${search}` : window.location.pathname);
  }, []);

  const flush = useCallback(
    (value: string) => {
      clearTimeout(timer.current);
      const text = value.trim();
      if (text === written.current) return;
      written.current = text;
      writeUrl({ q: text || null });
    },
    [writeUrl],
  );

  useEffect(() => {
    timer.current = setTimeout(() => flush(q), 400);
    return () => clearTimeout(timer.current);
  }, [q, flush]);

  // URL đổi từ nơi khác (tìm nhanh "Xem tất cả", bấm menu Tìm hàng, nút Back) → cập nhật ô tìm
  useEffect(() => {
    if (urlQuery === written.current) return;
    written.current = urlQuery;
    setQ(urlQuery);
  }, [urlQuery]);

  const urlFilters = useMemo(() => readFilters(params), [params]);
  const limit = Math.min(1000, Math.max(PAGE, Math.floor(Number(params.get("so"))) || PAGE));
  const typed = useDeferredValue(q);
  const filters = useMemo(() => {
    const f = { ...urlFilters };
    delete f.q;
    const text = typed.trim().slice(0, 100);
    return text ? { ...f, q: text } : f;
  }, [urlFilters, typed]);

  const { items, total, approximate, loading, error, server, retry } = useSearch(filters, limit);
  const hasCondition = Object.keys(filters).length > 0;
  const max = server ? 100 : 1000;

  return (
    <div className="space-y-5">
      <SearchFilters
        q={q}
        onQueryChange={setQ}
        filters={urlFilters}
        update={writeUrl}
        options={options}
        canFilterNoImage={canEdit && !server}
        loading={loading}
      />

      {error ? (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center gap-3 text-base">
            {error}
            <Button variant="outline" size="lg" onClick={retry}>
              <RotateCw /> Thử lại
            </Button>
          </AlertDescription>
        </Alert>
      ) : loading && items.length === 0 ? (
        <ResultsSkeleton />
      ) : (
        <>
          <p className="text-base text-muted-foreground" aria-live="polite">
            {total === 0
              ? hasCondition
                ? "Không tìm thấy mặt hàng phù hợp."
                : "Chưa có mặt hàng nào."
              : `Tìm thấy ${total} mặt hàng${total > items.length ? `, đang hiện ${items.length}` : ""}.`}
          </p>
          {approximate && total > 0 && (
            <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-base text-amber-900">
              Không có kết quả đúng hẳn. Dưới đây là hàng có tên <b>gần giống</b>, hãy xem kỹ tên và mã.
            </p>
          )}
          {/* Bấm vào một mặt hàng → ghi ngay chữ đang gõ lên URL để bấm Back không bị mất */}
          <div onClickCapture={() => flush(q)}>
            {items.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl border bg-background p-10 text-center">
                <SearchX className="size-12 text-muted-foreground" />
                <p className="text-lg">
                  {hasCondition
                    ? "Thử gõ ít chữ hơn, gõ không dấu, hoặc bỏ bớt bộ lọc."
                    : canEdit
                      ? "Bấm “Thêm mặt hàng” để bắt đầu."
                      : "Nhờ quản trị thêm mặt hàng vào hệ thống."}
                </p>
              </div>
            ) : (
              <div className="grid gap-3 lg:grid-cols-2 [&>*]:min-w-0">
                {items.map((p) => (
                  <ProductCard key={p.id} p={p} />
                ))}
              </div>
            )}
          </div>
          {total > items.length && limit < max && (
            <div className="flex justify-center">
              <Button variant="outline" size="xl" onClick={() => writeUrl({ so: String(Math.min(limit + PAGE, max)) })}>
                Xem thêm
              </Button>
            </div>
          )}
          {total > items.length && limit >= max && (
            <p className="text-center text-muted-foreground">Có nhiều kết quả, hãy gõ cụ thể hơn hoặc dùng bộ lọc.</p>
          )}
        </>
      )}
    </div>
  );
}
