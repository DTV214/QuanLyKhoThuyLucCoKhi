"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { refreshCatalog, refreshItems } from "@/lib/catalog/store";
import { getBrowserSupabase } from "@/lib/supabase/client";

const LOOKUP_TABLES = ["categories", "brands", "materials", "countries", "units", "warehouses"];
/** Quay lại sau khi ẩn lâu hơn mức này → tải lại, vì điện thoại có thể đã ngắt kết nối ngầm */
const HIDDEN_LIMIT_MS = 60_000;
/** Realtime đang mất kết nối → cứ 1 phút tự tải lại 1 lần */
const POLL_MS = 60_000;

type Row = { product_id?: string; id?: string };

/**
 * Lắng nghe thay đổi (Supabase Realtime, theo quyền RLS của người xem):
 * - tồn kho / mặt hàng đổi → chỉ cập nhật đúng mặt hàng đó trong danh sách tìm kiếm
 * - danh mục đổi → tải lại cả danh sách
 * - đang mở trang của mặt hàng đó hoặc trang Kho & Kệ → làm mới trang (không mất chữ đang gõ, hộp thoại đang mở)
 * Component này được tải SAU khi trang đã hiện (xem components/layout/live-parts.tsx).
 */
export function RealtimeSync() {
  const router = useRouter();
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  pathRef.current = pathname;

  useEffect(() => {
    const supabase = getBrowserSupabase();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let pageDirty = false;
    let fullDirty = false;
    let connected = false;
    let cancelled = false;
    let hiddenAt = document.hidden ? Date.now() : 0;
    const dirty = new Set<string>();

    const run = () => {
      if (document.hidden) return; // tab đang ẩn → để dành, quay lại mới tải
      if (fullDirty) refreshCatalog();
      else if (dirty.size) refreshItems([...dirty]);
      if (pageDirty) router.refresh();
      fullDirty = pageDirty = false;
      dirty.clear();
    };
    // Gom các thay đổi liền nhau trong 0,7 giây. Không đặt lại đồng hồ, để thay đổi liên tục vẫn được cập nhật.
    const schedule = () => {
      timer ??= setTimeout(() => {
        timer = undefined;
        run();
      }, 700);
    };
    const showsPage = (id?: string) => {
      const path = pathRef.current;
      return path === "/kho" || (id ? path === `/mat-hang/${id}` : /^\/mat-hang\/[0-9a-f-]{36}$/.test(path));
    };
    const onProduct = (id?: string) => {
      if (id) dirty.add(id);
      else fullDirty = true;
      if (showsPage(id)) pageDirty = true;
      schedule();
    };
    const onAll = () => {
      fullDirty = true;
      if (showsPage()) pageDirty = true;
      schedule();
    };

    // Tên kênh riêng cho mỗi lần gắn: tránh trùng kênh cũ chưa kịp gỡ (React dev chạy effect 2 lần)
    let channel = supabase
      .channel(`ton-kho-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "inventory" }, (m: { new: Row }) => onProduct(m.new?.product_id))
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, (m: { new: Row; old: Row }) => onProduct(m.new?.id ?? m.old?.id));
    for (const table of LOOKUP_TABLES) {
      channel = channel.on("postgres_changes", { event: "*", schema: "public", table }, onAll);
    }

    void (async () => {
      await supabase.realtime.setAuth(); // dùng phiên đăng nhập hiện tại → RLS áp dụng
      if (cancelled) return;
      channel.subscribe((status: string) => {
        connected = status === "SUBSCRIBED";
        // Kết nối xong (lần đầu hoặc nối lại) → tải lại để không sót thay đổi xảy ra trước đó
        if (connected) onAll();
      });
    })();

    const poll = setInterval(() => {
      if (!connected && !document.hidden) onAll();
    }, POLL_MS);

    const onVisible = () => {
      if (document.hidden) {
        hiddenAt = Date.now();
        return;
      }
      if (hiddenAt && Date.now() - hiddenAt > HIDDEN_LIMIT_MS) onAll();
      else run();
      hiddenAt = 0;
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onAll);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onAll);
      void supabase.removeChannel(channel);
    };
  }, [router]);

  return null;
}
