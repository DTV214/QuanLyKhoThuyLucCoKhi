# features/reports

Trang `/bao-cao` và xuất Excel, chỉ owner/admin.

- `getReport(from, to)` gọi 4 hàm `fn_report_*`. Thao tác đã huỷ bị loại ngay trong database.
- `ReportView` chỉ nhận dữ liệu. `ActivityChart` gồm 2 biểu đồ cột (Lấy, Nhập) chung thang đo; màu `#1E5AA8` / `#059669` đã kiểm tra cho người mù màu. Đếm **số lần thao tác**, không cộng số lượng vì mỗi hàng có đơn vị khác nhau. Luôn giữ bảng số đi kèm.
- Xuất Excel là Route Handler `GET /api/bao-cao/[loai]`: kiểm tra quyền → `fetchAll()` → `excel.ts` (ExcelJS). Trên 50.000 dòng thì báo lỗi, không cắt bớt.
- `excel.ts`, `queries.ts` chỉ chạy trên server, không export qua `index.ts`.
