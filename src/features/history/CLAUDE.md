# features/history

Trang `/lich-su`: mọi người xem (RLS: nhân viên chỉ thấy của mình), owner/admin được huỷ thao tác.

- `listMovements()` đọc `stock_movements` theo bộ lọc trên URL (`historyFiltersSchema`), có "Xem thêm" (tối đa 500 dòng). Quan hệ bảng ghi rõ tên khoá ngoại vì có 2 khoá trỏ tới `locations`.
- Nhãn "Đã huỷ" lấy từ RPC `fn_reversed_ids`, vì nhân viên không đọc được phiếu đảo của quản lý.
- `reverseMovement` → `fn_reverse_movement`: tạo dòng mới, không sửa hay xoá dòng cũ.
- Dấu + / −: chỉ có nơi đến là cộng, chỉ có nơi đi là trừ, có cả hai (chuyển chỗ) thì không có dấu.
- Giao diện: bảng từ 1088px, dưới đó là thẻ.
