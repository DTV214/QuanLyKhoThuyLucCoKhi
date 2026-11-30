# 07 — Lộ trình (cập nhật 30/11/2026)

✅ xong · 🔜 đang tới · ⏳ sau

| # | Giai đoạn | Nội dung | Trạng thái |
|---|---|---|---|
| 0 | Nền móng | Next.js, shadcn, schema DB, RLS, tài liệu | ✅ |
| 1 | Auth & người dùng | Đăng nhập, quên/đổi mật khẩu, tạo & khoá tài khoản, phân quyền | ✅ |
| 2 | Kho & Kệ, Danh mục | Sơ đồ kho, kệ, tầng; loại hàng + thông số riêng; hãng, vật liệu… | ✅ |
| **2.5** | **Responsive toàn bộ** | Menu "Thêm" trên điện thoại, hộp thoại toàn màn hình + nút dính đáy, bảng → thẻ, hàng lọc cuộn ngang. Ảnh mốc: `docs/screenshots/` | ✅ |
| 3 | Mặt hàng | Thêm/sửa mặt hàng, thông số động theo loại, ảnh Cloudinary, **kích thước & khối lượng** (chuẩn bị cho AI) | ✅ |
| 4 | Tìm kiếm | Tìm không dấu + bộ lọc (GĐ 3), **tìm nhanh Ctrl+K** ở mọi trang, **nút lọc nhanh** (Kho 1/Kho 2, Còn hàng, Sắp hết) | ✅ |
| 5 | Nhập / lấy / chuyển / kiểm kê | Lấy hàng 3 bước, phiếu nhập nhiều dòng (lỗi 1 dòng → huỷ cả phiếu), chuyển vị trí, kiểm kê (quản lý), chặn ngày tương lai. Thêm "Thông số khác" cho mặt hàng | ✅ |
| 6 | Realtime & thông báo | Số tồn tự cập nhật khi người khác nhập/lấy (không cần tải lại), chuông thông báo cho ông chủ/quản trị (ai lấy/nhập, sắp hết, kiểm kê). Chọn vị trí 2 bước: kệ có tên gợi nhớ → tầng | ✅ |
| 7 | Dashboard & báo cáo | Lịch sử nhập/xuất, huỷ thao tác sai (phiếu đảo), số liệu, biểu đồ, xuất Excel. Vá bảo mật database (migration 008) | ✅ đã thử trên dữ liệu thật (chưa thử file Excel nhập/xuất) |
| **7.5** | **Ảnh và tốc độ** | Mọi người thêm ảnh (trang mặt hàng, phiếu nhập); tạo hàng mới kèm ảnh ngay trong phiếu nhập; tìm ngay trên máy; khung chờ; trang nhẹ hơn; chặn tự đăng ký; chuẩn bị Vercel (migration 009) | ✅ xong, sẵn sàng dùng thử |
| **8** | **Trợ lý AI** | Hộp chat hỏi đáp (xem mục AI) | ⏳ sau khi dùng thử bản 7.5 ổn định |
| 9 | (Tuỳ chọn) QR | In nhãn QR cho kệ, quét để mở vị trí | ⏳ |

Mỗi giai đoạn từ nay **phải đạt chuẩn responsive (mục R) trước khi coi là xong**.

### Kết quả đo giai đoạn 7.5 (30/11/2026)
Đo bằng bản production trên máy phát triển, đã đăng nhập, dữ liệu thật (Supabase Mumbai). Đo lại trên Vercel sau khi đưa lên.

| Việc | Trước | Sau |
|---|---|---|
| Gõ tìm → ra kết quả (giữa, từ khoá giống nhau) | 1.633 ms | 15 ms (6–56 ms) |
| Số lần gọi máy chủ khi gõ / lọc | 10 lần mỗi lượt tìm | 0 |
| JavaScript phải tải để mở `/tim-hang` | khoảng 400 kB | 233 kB |
| Tải dữ liệu `/tim-hang` (giữa) | 1.505 ms | 418 ms |
| `/kho` | 1.023 ms | 562 ms |
| `/nhap-hang` | 925 ms | 521 ms |
| `/lich-su` | 1.751 ms | 630 ms |
| `/bao-cao` | 1.060 ms | 618 ms |
| `/nguoi-dung` | 915 ms | 336 ms |

- Lần mở đầu tiên còn tải danh sách hàng: khoảng 0,5 giây (7,6 kB với 6 mặt hàng).
- Cách đo tìm kiếm trước và sau không giống hệt nhau: lần sau theo dõi trực tiếp thay đổi trên trang, vì bộ hẹn giờ bị trình duyệt làm chậm khi trang ẩn. Vì vậy con số "trước" có thể cao hơn thực tế một chút.
- Với 5.000 mặt hàng giả lập (đo riêng bộ tìm kiếm): chuẩn bị 71 ms, tìm chậm nhất 52 ms.

### Lỗi tìm thấy khi thử trên dữ liệu thật (đã sửa)
- **Mở Nhập hàng từ menu bị hỏng trang** (có từ giai đoạn 4–5).
- Gõ "1,5" cho hàng tính theo cái bị hiểu thành "15".
- Lưu form sửa hàng làm mất ảnh người khác vừa thêm.
- Tài khoản mới tạo bị sai họ tên và quyền; thông báo lỗi hiện "0.000".

### Ghi chú để cải thiện sau
- **Thông số mặt hàng**: không thêm cột riêng cho từng loại thông số lạ nữa — dùng mục **Thông số khác** (tên – giá trị) hoặc **Mô tả**; cả hai đều tìm kiếm được.
- **Phân loại tuỳ chỉnh** (vd thêm "Ống dầu", "Ống thép" để lọc): hiện đã làm được qua Danh mục → Loại hàng (đặt "Thuộc loại" = Ống; lọc theo "Ống" tự gồm các loại con). Sẽ rà lại và cải thiện cách lọc nhiều cấp, thẻ (tag) tự do sau.
- **Phiếu xuất nhiều dòng** (lấy nhiều mặt hàng 1 lần cho 1 công trình): chưa làm, hiện lấy từng mặt hàng.

---

## R. Chuẩn responsive (áp dụng mọi trang)

Kiểm tra ở 3 khổ: **điện thoại 375px**, **máy tính bảng 768px**, **máy tính ≥ 1280px**.

> Lưu ý: cỡ chữ gốc 17px nên mốc Tailwind lệch theo: `sm` = 680px, `md` = 816px, `lg` = 1088px. Máy tính bảng 768px dùng giao diện điện thoại (menu dưới, thẻ thay bảng).

| Hạng mục | Yêu cầu |
|---|---|
| Không cuộn ngang | Không có thanh cuộn ngang ở 375px (trừ bên trong bảng dữ liệu có khung riêng) |
| Bảng dữ liệu | < 768px chuyển sang **dạng thẻ** (như trang Người dùng); hoặc khung cuộn ngang có cột đầu cố định |
| Nút bấm | Vùng chạm ≥ 44×44px; nút chính có thể dàn hết chiều ngang trên điện thoại |
| Hộp thoại | Trên điện thoại mở gần toàn màn hình, nút Lưu/Huỷ luôn nhìn thấy (không bị bàn phím che) |
| Menu | Điện thoại: thanh dưới cùng; mục thứ 5–6 (Báo cáo, Người dùng) vào nút **"Thêm"** — hiện đang bị ẩn, phải sửa |
| Thanh lọc / tab | Cuộn ngang được bằng tay hoặc tự xuống dòng, không bị cắt chữ |
| Chữ | Không nhỏ hơn 14px ở bất kỳ khổ nào; tiêu đề tự xuống dòng |
| Ô nhập số | `inputMode="numeric"` / `decimal` để bật bàn phím số trên điện thoại |

**Việc cụ thể của GĐ 2.5** (đã xong 27/11/2026 — dùng `src/lib/ui-classes.ts`: `DIALOG_MOBILE_FULL`, `STICKY_ACTIONS`, `SCROLL_ROW`; khung chung `src/components/layout/app-shell.tsx`):
1. Menu dưới điện thoại: thêm nút **Thêm** chứa Báo cáo, Người dùng, Tài khoản, Đăng xuất.
2. Header điện thoại: logo + tên rút gọn, nút đăng xuất gọn (chỉ icon có nhãn).
3. `/danh-muc`: bảng → thẻ trên điện thoại; hàng tab cuộn ngang.
4. `/kho`: nút "Thêm khu vực / Sửa kho / Ngừng dùng" xếp gọn; lưới kệ 2 cột; hộp chi tiết kệ vừa màn hình.
5. `/nguoi-dung`: nút lọc cuộn ngang ở 375px.
6. Hộp thoại (`FormDialog`, `ConfirmDialog`): toàn màn hình trên điện thoại, nút lưu dính đáy.
7. Chụp màn hình 3 khổ cho từng trang, lưu vào `docs/screenshots/` làm mốc so sánh.

---

## AI. Trợ lý AI (Giai đoạn 8)

### Mục tiêu (phần nhẹ, không phải trọng tâm)
Một **nút tròn "Hỏi trợ lý"** ở góc phải dưới mọi trang → mở khung chat. Ưu tiên theo thứ tự:

1. **Hướng dẫn dùng web** (chính): "Làm sao lấy hàng?", "Thêm kệ mới thế nào?", "Quên mật khẩu làm sao?". Kiến thức lấy từ `docs/06-HUONG-DAN-SU-DUNG.md`.
2. **Tra cứu dữ liệu thật trong kho** (chỉ đọc, theo quyền người hỏi): "Van bi 1/2 inch Parker còn bao nhiêu, ở kệ nào?", "Kệ K1-A-03 đang chứa gì?".
3. **Lời khuyên sắp xếp kho**: cảnh báo khi hàng **nặng / dài / cồng kềnh bất thường** so với kệ — vd ống inox 6m không nên đặt ở kệ 1,2m; hàng nặng nên để tầng thấp; tầng trên cùng chỉ để hàng nhẹ.
4. **Kiến thức cơ khí cơ bản** (phụ): hạt bắp là gì, 316 khác 316L thế nào, NPT khác BSPP, van bi chịu áp tầm bao nhiêu… — chỉ mức phổ thông.

### Bắt buộc: lưu ý độ chính xác
Dưới **mọi câu trả lời** có nhắc đến thông số / kiến thức kỹ thuật, hiện dòng cố định (không phụ thuộc AI có nhớ viết hay không):

> ⚠️ *Thông tin kỹ thuật do AI viết, có thể sai. Trước khi dùng cho lắp đặt, báo giá hoặc tư vấn khách, hãy kiểm tra catalogue của hãng hoặc tìm thêm trên Google.*

Ngoài ra:
- Câu trả lời phân biệt rõ **"Theo dữ liệu kho:"** (số liệu thật từ database) và **"Kiến thức chung (AI):"** (cần kiểm chứng).
- Thông số an toàn (áp suất, nhiệt độ) AI **không tự khẳng định** cho một mã hàng cụ thể nếu database không có — phải nói "chưa có trong dữ liệu, xem catalogue hãng".
- AI **không được** thêm/sửa/xoá/trừ kho. Chỉ đọc. Mọi thao tác vẫn qua giao diện có hộp xác nhận.
- Nút 👍/👎 dưới mỗi câu trả lời; 👎 ghi lại để quản trị xem câu nào AI trả lời sai.

### Dữ liệu cần chuẩn bị từ GĐ 2–3 (để AI khuyên được)
| Ở đâu | Trường mới | Dùng cho |
|---|---|---|
| `racks` | ✅ `level_width_mm`, `level_depth_mm`, `level_height_mm`, `level_max_load_kg` | so sánh với hàng |
| `products` | ✅ `length_mm`, `width_mm`, `height_mm`, `weight_g`; `temp_min/max`, `pressure_max`, `media` | cảnh báo hàng quá dài/nặng; AI đọc thông số thật |
| `products.specs` | áp suất, nhiệt độ… theo loại (đã có từ GĐ 2) | AI đọc thông số thật thay vì đoán |

→ Thêm vào migration của **GĐ 3**; form kệ thêm ô kích thước & tải trọng (không bắt buộc).
→ Khi cất hàng (GĐ 5) có thể hiện cảnh báo nhẹ ngay trên giao diện (không cần AI): "Hàng dài 600cm, tầng chỉ sâu 120cm".

### Kỹ thuật đề xuất
| Hạng mục | Lựa chọn |
|---|---|
| Mô hình | Claude API (`@anthropic-ai/sdk`), mặc định **`claude-opus-5-5`** với `output_config.effort: "low"` cho chat (nhanh, tiết kiệm). Có thể đổi sang model rẻ hơn nếu chủ muốn giảm chi phí — đó là quyết định của chủ |
| Cách chạy | **Route Handler** `POST /api/tro-ly` trong Next.js (Node.js), trả lời dạng **streaming** (chữ hiện dần). Dùng **Tool Runner** của SDK với các tool chỉ-đọc chạy trên server **bằng phiên đăng nhập của người hỏi** (RLS áp dụng, nhân viên không xem được thứ ngoài quyền) |
| Tools (chỉ đọc) | `search_products(query, filters)` → `fn_search_products`; `get_product(id)`; `get_rack(code)` → tầng, kích thước, tải trọng, hàng đang chứa; `check_fit(productId, locationId)` → so kích thước/khối lượng với tầng kệ |
| Kiến thức hướng dẫn | Nội dung `docs/06-HUONG-DAN-SU-DUNG.md` + bảng thuật ngữ `docs/00-TONG-QUAN.md` đặt trong system prompt, **bật prompt caching** (phần này không đổi → rẻ ~90% từ câu thứ 2) |
| An toàn | `ANTHROPIC_API_KEY` chỉ ở server; giới hạn số câu hỏi / người / ngày; xử lý `stop_reason: "refusal"` (kèm fallback); không gửi email/SĐT nhân viên vào AI |
| Lưu trữ | Bảng `ai_conversations`, `ai_feedback` (👍/👎) — RLS: mỗi người xem chat của mình, quản lý xem phản hồi |
| Giao diện | Nút nổi góc phải dưới (trên điện thoại nằm trên thanh menu), khung chat toàn màn hình trên điện thoại; gợi ý sẵn 3–4 câu hỏi mẫu; dòng lưu ý cố định ở chân khung chat |

### Phương án khác (để chủ chọn khi tới GĐ 8)
- **Managed Agents** của Anthropic (Anthropic chạy vòng lặp agent): ít code hơn nhưng thêm phí theo thời gian phiên và lưu lịch sử phía Anthropic; tools vẫn phải chạy ở server mình để giữ phân quyền. Với hộp hỏi đáp ngắn như này, cách tự chạy trong Next.js ở trên đơn giản và rẻ hơn.

### Ước lượng chi phí (để chủ cân nhắc)
Mỗi câu hỏi ≈ vài nghìn token vào (phần lớn được cache) + vài trăm token ra. Sẽ đo thực tế bằng `response.usage` ở bản thử và báo lại trước khi bật cho toàn công ty.

### Tiêu chí xong
- Trả lời đúng ≥ 90% bộ 30 câu hỏi mẫu về cách dùng web (soạn từ tài liệu hướng dẫn).
- Câu về số lượng/vị trí lấy đúng dữ liệu thật và tôn trọng phân quyền.
- Lưu ý ⚠️ luôn hiện; AI không có bất kỳ tool ghi dữ liệu nào.
- Dùng tốt trên điện thoại.
