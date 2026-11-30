# features/products

Mặt hàng — trang `/mat-hang/[id]` (chi tiết), `/mat-hang/moi`, `/mat-hang/[id]/sua` (owner/admin).

## Dữ liệu (migration 005)
Ngoài trường cơ bản, mặt hàng có: `quality_standard`, `connection_a/b` (2 đầu nối, có thể khác cỡ), `temp_min/temp_max` (°C), `pressure_max` (bar), `media text[]` (môi chất), `length_mm/width_mm/height_mm/weight_g`, `images jsonb [{url, publicId}]` (≤ 8, ảnh đầu = ảnh chính; trigger tự chép sang `image_url`), `description`, `specs` (theo `categories.spec_schema`).

## Tìm kiếm
Xem `src/features/search/CLAUDE.md`.

## Ảnh (Cloudinary)
- `upload.ts`: thu nhỏ trong trình duyệt (≤ 1600px, JPEG) → xin chữ ký `POST /api/upload/signature` (mọi tài khoản đang hoạt động) → tải thẳng lên `CLOUDINARY_FOLDER/mat-hang`.
- `AddPhotos` (trang mặt hàng, dòng phiếu nhập): tải xong lưu luôn bằng `addProductImages` → `fn_add_product_images` (chỉ thêm, khoá dòng, tối đa 8 ảnh).
- `ImageUploader` (form quản lý): thêm, xoá, đổi thứ tự. Form gửi `openedImageIds`, nhờ đó `saveProduct` **giữ lại ảnh người khác vừa thêm**; `updated_at` đổi giữa chừng thì yêu cầu lưu lại.
- `QuickCreateDialog`: quản lý tạo hàng mới kèm ảnh ngay trong phiếu nhập.
- `image-usage.ts`: chỉ xoá trên Cloudinary khi chắc chắn không mặt hàng nào dùng; không kiểm tra được thì giữ lại.
- Đóng tab giữa chừng có thể để lại ảnh không dùng trên Cloudinary (chưa có dọn tự động).
- Hiển thị qua `cldUrl(url, width)` (`src/lib/cloudinary-url.ts`) — f_auto, q_auto.

## Quy tắc
- `saveProduct` lọc `specs` theo `spec_schema` của loại hàng (bỏ khoá lạ, ép số, kiểm tra lựa chọn).
- Không xoá mặt hàng: `setProductActive` (ngừng kinh doanh) để giữ lịch sử.
- Số tồn KHÔNG sửa ở đây — chỉ qua nhập/lấy/kiểm kê (giai đoạn 5).
