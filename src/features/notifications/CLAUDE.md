# features/notifications

Giai đoạn 6 — **thời gian thực**.

- `RealtimeSync` + `NotificationBell` được **tải sau** khi trang đã hiện (`components/layout/live-parts.tsx`) vì kéo theo supabase-js. `RealtimeSync` nghe `inventory`, `products` → cập nhật đúng mặt hàng đó trong danh sách; nghe bảng danh mục → tải lại cả danh sách. Chỉ `router.refresh()` khi đang ở `/kho` hoặc trang của mặt hàng đó. Kết nối lại, có mạng lại, ẩn quá 1 phút → tải lại cả danh sách; mất kết nối → tự tải mỗi phút.
- `NotificationBell` (chỉ owner/admin): đọc 30 thông báo mới nhất từ bảng `notifications` (do RPC tạo: `stock_out`, `stock_in`, `low_stock`, `adjust`), lắng nghe INSERT có `recipient_id = mình` → thêm vào danh sách + toast. Bấm thông báo có `payload.product_id` → mở trang mặt hàng. `markNotificationsRead(ids | "all")`.
- Kênh realtime: tạo đồng bộ với tên ngẫu nhiên, `subscribe()` sau `realtime.setAuth()`, gỡ khi unmount (React dev chạy effect 2 lần — dùng chung tên kênh sẽ lỗi "cannot add callbacks after subscribe"). Không dùng `crypto.randomUUID` (không có khi mở qua `http://192.168…`).
- Bảng cần nằm trong publication `supabase_realtime`: migration 003 (inventory, notifications, stock_movements) và 009 (products + danh mục). Đăng ký bảng **chưa** có trong publication làm hỏng cả kênh.
- Người thao tác không tự nhận thông báo của mình (`fn_notify_managers(p_exclude)`), nên chỉ có 1 quản lý thì chuông có thể trống.
