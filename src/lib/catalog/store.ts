import { buildIndex, mergeIndex, type CatalogIndex } from "./engine";
import type { CatalogItem, CatalogOptions, CatalogResponse } from "./types";

/**
 * Danh sách hàng dùng chung cho mọi ô tìm kiếm. CHỈ nằm trong bộ nhớ của trang
 * (không lưu xuống máy), xoá sạch khi đăng xuất hoặc đổi người dùng.
 *
 * Mỗi lúc chỉ chạy 1 yêu cầu, thay đổi đến trong lúc chờ được xếp hàng, nên dữ liệu cũ
 * không thể về sau rồi đè lên dữ liệu mới. Lỗi mạng → giữ dữ liệu đang có và tự thử lại.
 */
export type CatalogState = {
  /** local = tìm trên máy · server = kho quá lớn (> 5.000), tìm trên máy chủ */
  mode: "loading" | "local" | "server";
  index: CatalogIndex | null;
  options: CatalogOptions | null;
  /** lần tải gần nhất bị lỗi. Chưa có dữ liệu thì chuyển sang tìm trên máy chủ. */
  failed: boolean;
};

export const INITIAL_STATE: CatalogState = { mode: "loading", index: null, options: null, failed: false };
const TIMEOUT_MS = 20_000;
const MAX_IDS = 100;

let state = INITIAL_STATE;
let userId: string | null = null;
let generation = 0; // tăng khi đổi người dùng → bỏ qua mọi kết quả đang bay về
let running = false;
let wantFull = false;
const wantIds = new Set<string>();
let attempts = 0;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

export const getCatalogState = () => state;
export function subscribeCatalog(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}
function setState(next: Partial<CatalogState>) {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
}

export function startCatalog(id: string) {
  if (userId === id) return;
  stopCatalog();
  userId = id;
  refreshCatalog();
}

export function stopCatalog() {
  generation++;
  userId = null;
  running = false;
  wantFull = false;
  wantIds.clear();
  attempts = 0;
  clearTimeout(retryTimer);
  state = INITIAL_STATE;
  listeners.forEach((fn) => fn());
}

/** Tải lại toàn bộ */
export function refreshCatalog() {
  if (!userId) return;
  wantFull = true;
  void pump();
}

/** Chỉ tải lại các mặt hàng vừa thay đổi (sau khi lấy / nhập / thêm ảnh, hoặc có tín hiệu realtime) */
export function refreshItems(ids: string[]) {
  if (!userId || state.mode === "server") return;
  for (const id of ids) wantIds.add(id);
  void pump();
}

async function pump() {
  if (running || !userId) return;
  const gen = generation;
  running = true;
  clearTimeout(retryTimer);
  try {
    while (gen === generation && (wantFull || wantIds.size)) {
      const full = wantFull || !state.index || wantIds.size > MAX_IDS;
      const ids = full ? [] : [...wantIds];
      const taken = [...wantIds];
      wantFull = false;
      wantIds.clear();
      try {
        const data = await load(ids);
        if (gen !== generation) return;
        apply(full, ids, data);
        attempts = 0;
      } catch {
        if (gen !== generation) return;
        // xếp lại để lần sau thử tiếp
        if (full) wantFull = true;
        taken.forEach((id) => wantIds.add(id));
        setState({ failed: true });
        retryTimer = setTimeout(() => void pump(), Math.min(60_000, 3000 * 2 ** attempts++));
        return;
      }
    }
  } finally {
    if (gen === generation) running = false;
  }
}

async function load(ids: string[]): Promise<CatalogResponse> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`/api/hang-hoa${ids.length ? `?ids=${ids.join(",")}` : ""}`, { cache: "no-store", signal: ctrl.signal });
    if (!res.ok) throw new Error(String(res.status));
    return (await res.json()) as CatalogResponse;
  } finally {
    clearTimeout(timer);
  }
}

function apply(full: boolean, ids: string[], data: CatalogResponse) {
  if (full) {
    const options = data.options ?? state.options;
    if (data.items === null) setState({ mode: "server", index: null, options, failed: false });
    else setState({ mode: "local", index: buildIndex(data.items), options, failed: false });
    return;
  }
  const index = mergeIndex(state.index!, ids, data.items ?? ([] as CatalogItem[]));
  setState({ index, failed: false });
  if (data.count !== index.entries.length) wantFull = true; // lệch số lượng = đã bỏ lỡ thay đổi nào đó
}
