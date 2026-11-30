# features/search

Mọi ô tìm hàng: trang `/tim-hang` (`SearchView`), tìm nhanh Ctrl+K (`QuickSearch`), ô chọn hàng trong phiếu nhập (`ProductPicker`).

## Cách chạy
1. Đăng nhập xong, `LiveData` (`components/layout/live-parts.tsx`) tải danh sách gọn 1 lần: `GET /api/hang-hoa` → `fn_catalog`.
2. `src/lib/catalog/store.ts` giữ danh sách **chỉ trong bộ nhớ**, xoá khi đăng xuất / đổi người dùng.
3. `src/lib/catalog/engine.ts` tìm + lọc ngay trên máy, không gọi mạng. Component gọi `useSearch(filters, limit, enabled?)`.
4. Có thay đổi → `refreshItems([id])` chỉ tải lại mặt hàng đó. **Mọi thao tác đổi tồn / ảnh / thông tin hàng phải gọi `refreshItems`** sau khi action thành công. Máy khác được cập nhật qua `RealtimeSync`.
5. Kho > 5.000 mặt hàng, hoặc chưa tải được danh sách → tự chuyển sang `GET /api/hang-hoa/tim` (`searchOnServer` → `fn_search_products`).

## Quy tắc
- **Không bao giờ đoán số / kích cỡ** (phi8 ≠ phi6, 316 ≠ 304). Chỉ đoán lỗi gõ chữ khi không có kết quả, và phải ghi rõ "gần giống".
- Sửa `engine.ts` hoặc `lib/text.ts` → chạy `npm run test:search`. Đổi quy tắc lọc thì sửa cả hàm SQL cho cùng nghĩa.
- Chữ đang gõ nằm trong state; URL chỉ ghi bằng `history.replaceState` (không gọi máy chủ). Trang khác vẫn dùng `useUrlFilters()`.
