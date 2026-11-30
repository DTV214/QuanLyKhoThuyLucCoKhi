"use client";

import { Bell } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { startCatalog, stopCatalog } from "@/lib/catalog/store";

// Realtime + chuông kéo theo thư viện Supabase (nặng) → chỉ tải SAU khi trang đã hiện và bấm được
const RealtimeSync = dynamic(() => import("@/features/notifications/components/realtime-sync").then((m) => m.RealtimeSync), { ssr: false });
const NotificationBell = dynamic(
  () => import("@/features/notifications/components/notification-bell").then((m) => m.NotificationBell),
  { ssr: false, loading: BellPlaceholder },
);

function BellPlaceholder() {
  return (
    <Button variant="outline" size="icon-lg" className="size-11" aria-label="Thông báo (đang tải)" disabled>
      <Bell className="size-5" />
    </Button>
  );
}

function useAfterLoad() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 600);
    return () => clearTimeout(t);
  }, []);
  return ready;
}

/** Giữ danh sách hàng trong bộ nhớ khi đang đăng nhập (xoá khi đăng xuất) + nghe thay đổi */
export function LiveData({ userId }: { userId: string }) {
  const ready = useAfterLoad();
  useEffect(() => {
    startCatalog(userId);
    return stopCatalog;
  }, [userId]);
  return ready ? <RealtimeSync /> : null;
}

export function LazyBell({ userId }: { userId: string }) {
  return useAfterLoad() ? <NotificationBell userId={userId} /> : <BellPlaceholder />;
}
