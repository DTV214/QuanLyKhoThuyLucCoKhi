"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { searchCatalog, toSearchItem } from "./engine";
import { getCatalogState, INITIAL_STATE, subscribeCatalog } from "./store";
import type { Filters, SearchItem, SearchResult } from "./types";

export function useCatalog() {
  return useSyncExternalStore(subscribeCatalog, getCatalogState, () => INITIAL_STATE);
}

/** Bản mới nhất của một mặt hàng (tồn, ảnh tự cập nhật), hoặc null nếu chưa có trong danh sách */
export function useCatalogItem(id: string | undefined): SearchItem | null {
  const { index, options } = useCatalog();
  return useMemo(() => {
    const entry = id ? index?.byId.get(id) : undefined;
    return entry && options ? toSearchItem(entry.item, options) : null;
  }, [id, index, options]);
}

const EMPTY: SearchResult = { items: [], total: 0, approximate: false };

/**
 * Tìm hàng: có danh sách trên máy → ra ngay, không gọi mạng.
 * Kho quá lớn hoặc chưa tải được danh sách → chờ ngừng gõ 300ms rồi hỏi máy chủ.
 * `enabled = false` (vd ô tìm còn trống) → không tìm gì.
 */
export function useSearch(filters: Filters, limit: number, enabled = true) {
  const { mode, index, options, failed } = useCatalog();
  const key = JSON.stringify(filters);
  const useServer = mode === "server" || (mode === "loading" && failed);

  const local = useMemo(
    () => (enabled && index && options ? searchCatalog(index, options, JSON.parse(key) as Filters, limit) : null),
    [enabled, index, options, key, limit],
  );

  const [remote, setRemote] = useState<{ key: string; result: SearchResult; error: string | null } | null>(null);
  const [retry, setRetry] = useState(0);
  const remoteKey = `${key}|${limit}`;
  useEffect(() => {
    if (!useServer || !enabled) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      let result = EMPTY;
      let error: string | null = null;
      try {
        const params = new URLSearchParams(JSON.parse(key) as Record<string, string>);
        params.set("so", String(Math.min(100, Math.max(30, limit))));
        const res = await fetch(`/api/hang-hoa/tim?${params}`, { cache: "no-store", signal: ctrl.signal });
        const json = await res.json();
        if (res.ok) result = json as SearchResult;
        else error = (json as { error?: string }).error ?? "Không tìm được";
      } catch {
        error = "Mất kết nối mạng. Kiểm tra mạng rồi bấm Thử lại.";
      }
      if (!ctrl.signal.aborted) setRemote({ key: remoteKey, result, error });
    }, 300);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [useServer, enabled, key, limit, remoteKey, retry]);

  if (!enabled) return { ...EMPTY, loading: false, error: null, server: useServer, retry: () => {} };
  if (local) return { ...local, loading: false, error: null, server: false, retry: () => {} };
  const fresh = remote?.key === remoteKey;
  return {
    ...(useServer && remote ? remote.result : EMPTY),
    loading: !useServer || !fresh,
    error: fresh ? remote.error : null,
    server: useServer,
    retry: () => {
      setRemote(null);
      setRetry((n) => n + 1);
    },
  };
}
