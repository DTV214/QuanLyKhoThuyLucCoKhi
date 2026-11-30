# 06 — Hướng dẫn sử dụng

Tài liệu cho người dùng trong công ty. Phần A làm **một lần** khi cài đặt; các phần sau là thao tác hằng ngày.

---

## A. Cài đặt lần đầu (người phụ trách kỹ thuật)

### A1. Điền file `.env.local`
Mở file `.env.local` ở thư mục dự án, kiểm tra từng dòng:

| Dòng | Lấy ở đâu | Ví dụ đúng |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → Data API | `https://rerpkesfmjffkyfuftjb.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API Keys → **Publishable key** | `sb_publishable_…` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → API Keys → **Secret key** (bấm con mắt để hiện) | `sb_secret_…` |
| `SUPABASE_PROJECT_ID` | Supabase → Project Settings → General | `rerpkesfmjffkyfuftjb` |
| `DATABASE_URL` | Supabase → nút **Connect** → Session pooler → URI, thay `[YOUR-PASSWORD]` | `postgresql://postgres.rerpk…:MatKhau@aws-0-ap-south-1.pooler.supabase.com:5432/postgres` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary → tên môi trường ở góc trên bên trái (chữ thường) | `dratbz8bh` |
| `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Cloudinary → Settings → API Keys | |
| `OWNER_EMAIL` | **Email thật** của ông chủ (dùng để đăng nhập và nhận link quên mật khẩu) | `chu@thanhdanh.vn` |
| `OWNER_PASSWORD` | Mật khẩu ông chủ: **≥ 8 ký tự, có cả chữ và số** | `ThanhDanh2026` |
| `OWNER_FULL_NAME` | Họ tên ông chủ | `Võ Minh Cương` |

> Mật khẩu database có ký tự đặc biệt thì phải viết mã: `@` → `%40`, `#` → `%23`, `/` → `%2F`, `:` → `%3A`.

### A2. Tạo bảng và dữ liệu mẫu
```powershell
npm run db:migrate
```
Chạy lại bất cứ lúc nào có file migration mới (lệnh tự bỏ qua file đã chạy). Thành công khi dòng cuối có `Xong: { kho: '2', ... }`.

### A3. Tắt đăng ký tự do (bắt buộc)
Supabase → **Authentication → Sign In / Providers → Email** → tắt **"Allow new users to sign up"** → Save.
Nếu không tắt, người ngoài có thể tự tạo tài khoản qua API (tài khoản đó bị khoá, không vào được dữ liệu kho).

### A4. Cấu hình link email
Supabase → **Authentication → URL Configuration**:
- **Site URL**: `http://localhost:3000` (khi đưa lên mạng: xem `docs/08-DUA-LEN-VERCEL.md`)
- **Redirect URLs**: thêm `http://localhost:3000/auth/callback`

### A5. Tạo tài khoản ông chủ
```powershell
npm run seed:owner
```
Xong thì **xoá dòng `OWNER_PASSWORD`** trong `.env.local`.

**Chưa có ông chủ, hoặc tạo tài khoản thẳng trên trang Supabase?** Tài khoản tạo trên trang Supabase luôn **bị khoá** cho đến khi được mở. Đặt quyền và mở khoá bằng:
```powershell
npm run set-role -- email-cua-ban@congty.vn owner "Họ và tên"
```
Rồi tải lại trang web. Lệnh này cũng dùng để đổi quyền bất kỳ tài khoản nào (`owner`, `admin`, `staff`).

### A6. Chạy web
```powershell
npm run dev
```
Mở trình duyệt: http://localhost:3000

---

## B. Đăng nhập

1. Mở trang web → hiện màn hình **Đăng nhập**.
2. Gõ **Email** và **Mật khẩu** được cấp → bấm nút xanh **Đăng nhập**.
   - Muốn xem lại mật khẩu đã gõ: bấm **Hiện** ở cuối ô mật khẩu.
3. **Lần đầu đăng nhập** (tài khoản do quản lý tạo): hệ thống bắt đổi mật khẩu.
   Gõ mật khẩu mới 2 lần (≥ 8 ký tự, có chữ và số) → **Đổi mật khẩu và bắt đầu**.
4. Báo lỗi **"Email hoặc mật khẩu không đúng"** → kiểm tra lại, chú ý chữ hoa/thường.
   Sai nhiều lần liên tiếp sẽ bị tạm khoá vài phút.
5. Báo **"Tài khoản đã bị khoá"** → liên hệ ông chủ hoặc quản trị.

### Quên mật khẩu
1. Ở màn hình đăng nhập bấm **Quên mật khẩu?**
2. Gõ email → **Gửi link đặt lại mật khẩu**.
3. Mở hộp thư, bấm link trong email (link có hạn, nên làm ngay).
4. Gõ mật khẩu mới 2 lần → **Lưu mật khẩu mới**.

Hoặc nhờ quản trị bấm **Đặt lại mật khẩu** cho bạn (xem mục D).

### Sửa họ tên của mình
Bấm vào **tên / ảnh đại diện** (góc trên bên phải; điện thoại: **Thêm → Tài khoản của tôi**) → sửa **Họ và tên**, **Số điện thoại** → **Lưu thông tin**. Họ tên hiện ở lời chào và trong lịch sử lấy/nhập hàng.

### Tự đổi mật khẩu
Bấm vào **tên của bạn** (góc trên bên phải) → trang **Tài khoản của tôi** → nhập mật khẩu hiện tại và mật khẩu mới → **Đổi mật khẩu**.

### Đăng xuất
Máy tính: bấm **Đăng xuất** ở góc trên bên phải. Điện thoại: nút **Thêm** ở menu dưới → **Đăng xuất**. Dùng máy chung thì luôn đăng xuất khi xong việc.

---

## C. Màn hình chính

| Menu | Ai thấy | Dùng để |
|---|---|---|
| **Tìm hàng** | tất cả | tìm hàng, xem vị trí & thông số, **lấy hàng**, chuyển; quản lý thêm/sửa mặt hàng, kiểm kê |
| **Nhập hàng** | tất cả | phiếu nhập nhiều dòng |
| **Lịch sử** | tất cả | xem ai lấy/nhập gì (nhân viên chỉ thấy của mình); quản lý huỷ thao tác ghi nhầm |
| **Kho & Kệ** | tất cả | xem sơ đồ kho; quản lý sửa kho/khu/kệ |
| **Báo cáo** | ông chủ, quản trị | số liệu hôm nay, biểu đồ, hàng cần nhập thêm, xuất Excel |
| **Người dùng** | ông chủ, quản trị | tạo và quản lý tài khoản |

Trên điện thoại và máy tính bảng, menu nằm ở **dưới cùng màn hình**: 4 mục chính và nút **Thêm** (☰) — bấm vào để thấy Báo cáo, Người dùng, **Tài khoản của tôi** và **Đăng xuất**.

---

## D. Quản lý người dùng (ông chủ, quản trị)

Menu **Người dùng**.

### Thêm tài khoản
1. Bấm **Thêm tài khoản**.
2. Điền **Họ và tên**, **Email** (bắt buộc), **Số điện thoại** (không bắt buộc).
3. Chọn quyền: **Nhân viên** hoặc **Quản trị** (chỉ ông chủ thấy ô Quản trị).
4. Bấm **Tạo tài khoản** → màn hình hiện **mật khẩu tạm** (vd `TDkmqp4827`).
5. Bấm **Sao chép thông tin đăng nhập** rồi gửi Zalo/tin nhắn cho nhân viên, hoặc đọc trực tiếp.
   **Mật khẩu tạm chỉ hiện 1 lần.** Quên chép thì dùng **Đặt lại mật khẩu**.

### Các thao tác khác — nút **Thao tác** ở mỗi dòng
| Nút | Tác dụng |
|---|---|
| **Sửa thông tin** | đổi họ tên, số điện thoại (email không đổi được) |
| **Đặt lại mật khẩu** | tạo mật khẩu tạm mới, người dùng phải đổi khi đăng nhập |
| **Đổi quyền** *(chỉ ông chủ)* | chuyển giữa Nhân viên ↔ Quản trị |
| **Khoá tài khoản** | người đó bị đăng xuất và không vào được nữa (dùng khi nghỉ việc). Lịch sử vẫn giữ |
| **Mở khoá tài khoản** | cho dùng lại |

Ô tìm kiếm phía trên gõ không dấu được (vd `pham thi`). Nút lọc: **Tất cả / Đang hoạt động / Đã khoá**.
Trạng thái **"Chờ đổi mật khẩu"** = người đó chưa đăng nhập lần đầu.

---

## E. Kho & Kệ

Menu **Kho & Kệ**.

### Xem sơ đồ (mọi người)
1. Bấm chọn **Kho 1 – Trong nhà** hoặc **Kho 2 – Kho lớn** ở trên cùng.
2. Mỗi khung là một **khu vực** (vd `K1-A Khu A – Fitting & hạt bắp`), bên trong là các **kệ**.
3. Mỗi ô kệ ghi mã kệ (vd **K1-A-01**), số tầng, và số mặt hàng đang nằm trên kệ (ô xanh) hoặc **Trống**.
4. Bấm vào một kệ → hiện các tầng **xếp như kệ thật (tầng cao nhất ở trên)**, kèm **mã vị trí** từng tầng, vd **K1-A-01-T2**.

> **Mã vị trí** = Kho – Khu – Kệ – Tầng. Nên in mã này dán lên từng tầng kệ, để khi phần mềm báo "lấy tại K1-A-01-T2" là đi đúng chỗ.

### Sửa sơ đồ (ông chủ, quản trị)
| Việc | Cách làm |
|---|---|
| Thêm khu vực | chọn kho → **Thêm khu vực** → nhập **Mã khu** (vd `D`) và tên |
| Thêm kệ | trong khung khu vực → **Thêm kệ** → nhập **Mã kệ** (vd `04`) và **Số tầng** → các tầng tự được tạo |
| Thêm/bớt tầng | bấm vào kệ → **Sửa kệ / số tầng** → đổi số tầng. Bớt tầng chỉ được khi tầng bị bỏ đang trống |
| Đổi mã | sửa mã kho/khu/kệ → mọi mã vị trí tự đổi theo (nhớ in lại nhãn) |
| Ngừng dùng | **Ngừng dùng** ở kho/khu/kệ → ẩn khỏi danh sách. Chỉ làm được khi không còn hàng ở đó. Tick **Hiện cả mục ngừng dùng** để xem lại và bấm **Dùng lại** |
| Thêm kho mới | **Thêm kho** cạnh nút chọn kho |

Mã chỉ gồm chữ không dấu và số, tối đa 6 ký tự, tự viết hoa.

---

## E2. Tìm hàng & xem mặt hàng (mọi người)

Menu **Tìm hàng**.
1. Gõ vào ô tìm: tên, mã, cỡ, hãng, vật liệu hoặc **mã kệ**. Gõ **không dấu** cũng được; ký hiệu Φ gõ là `phi` (vd `van phi8`). Kết quả hiện ngay khi ngừng gõ.
2. Bấm nút **Bộ lọc** (biểu tượng thanh trượt) để lọc thêm: Kho, Loại hàng, Thương hiệu, Vật liệu, Xuất xứ, **Môi chất** (axit, kiềm, dầu…), **Chịu được nhiệt độ** (vd 250 → chỉ hiện hàng chịu được 250 °C), **Cỡ đầu nối** (vd Φ8), **Chỉ hàng còn trong kho**, **Sắp hết hàng**. Bấm **Bỏ hết bộ lọc** để xoá.
3. Mỗi thẻ hàng cho biết: số còn (xanh = đủ, cam = sắp hết, đỏ = hết) và **mã vị trí** đang chứa (vd `K1-A-01-T2 (8)`).
4. Bấm vào thẻ → trang mặt hàng: ảnh, tồn kho từng vị trí (Kho › Khu › Kệ › Tầng), bảng thông số, mô tả.

> Có thể gửi đường link trang tìm kiếm cho đồng nghiệp — bộ lọc đi theo link.

**Mẹo tìm:** gõ tới đâu ra tới đó, không cần dấu. `phi8`, `phi 8`, `Φ8` là như nhau. Web **không đoán số hoặc cỡ**: gõ `phi8` không ra `phi6`. Nếu thấy khung vàng "gần giống" nghĩa là không có kết quả đúng hẳn, hãy xem kỹ tên và mã.

## E2b. Tìm nhanh từ bất kỳ trang nào
Bấm nút **🔍 Tìm nhanh** trên thanh đầu trang (máy tính: phím **Ctrl + K**). Gõ tên/mã → bấm vào mặt hàng để mở, hoặc **Xem tất cả kết quả**.

## E2b2. Chọn vị trí cất / chuyển đến (2 bước)
Ở phiếu nhập và hộp chuyển hàng:
1. Nếu mặt hàng đang có sẵn ở đâu đó, các **ô "chỗ đang có hàng"** hiện trên cùng — bấm 1 cái là chọn xong.
2. Không thì **Bước 1: chọn kệ** — danh sách ghi mã kệ kèm **tên gợi nhớ** (vd `K1-A-01 · Kệ to gần cửa`), nhóm theo Kho · Khu. Ghi chú của kệ (vd "bên trái lối vào") hiện màu vàng bên dưới.
3. **Bước 2: bấm tầng** — nút to "Tầng 4 … Tầng 1" xếp như kệ thật (tầng cao ở trên).

> Quản trị đặt **tên gợi nhớ** và **ghi chú vị trí** cho từng kệ ở **Kho & Kệ → bấm kệ → Sửa kệ**. Nên đặt cho mọi kệ để nhân viên mới cũng tìm được.

## E2c. Lấy hàng (mọi người)
1. Tìm hàng → bấm vào mặt hàng. Phần **Tồn kho** liệt kê từng vị trí (vd **K1-A-01-T2** = Kho 1, Khu A, Kệ 01, Tầng 2) và số lượng.
2. Đi đến đúng vị trí đó, bấm **Lấy hàng** ở dòng vị trí.
3. Nhập số lượng bằng nút **−** / **+** (hoặc gõ số; **Lấy hết** để lấy toàn bộ). Ô "Lấy cho việc gì?" ghi công trình/khách (không bắt buộc). Ngày mặc định hôm nay.
4. Bấm **Tiếp tục** → màn hình **kiểm tra lại**: vị trí, số lấy, số còn lại. Đúng thì bấm **Xác nhận lấy …**, sai thì **Sửa lại**.
5. Màn hình kết quả cho biết **còn lại tại vị trí đó** và **tổng còn trong kho**. Ông chủ / quản trị nhận thông báo ai đã lấy gì.

> Không lấy được quá số đang có tại vị trí đó. Hai người cùng lấy một lúc: hệ thống xử lý lần lượt, không bao giờ âm kho.

## E2d. Nhập hàng (mọi người)
Menu **Nhập hàng** (hoặc trong trang mặt hàng bấm **Nhập thêm hàng này** — dòng đầu được điền sẵn).
1. **Thông tin phiếu**: ngày nhập (mặc định hôm nay), nhà cung cấp, số hoá đơn, ghi chú — đều không bắt buộc.
2. Mỗi **dòng**: gõ tên/mã để chọn **mặt hàng** → chọn **vị trí cất** (các vị trí đang chứa hàng đó hiện đầu danh sách, đã chọn sẵn chỗ nhiều nhất) → **số lượng**.
3. **Thêm dòng hàng** cho mặt hàng khác. **Bỏ dòng** để xoá.
4. Bấm **Kiểm tra & nhập kho** → xem lại danh sách → **Xác nhận nhập kho**. Thành công sẽ hiện **số phiếu** (vd `PN261129-00012`).

> Nếu 1 dòng sai (vd nhập 1,5 cho hàng tính theo cái), **cả phiếu không được lưu** và hệ thống báo "Dòng N: …" để sửa — không bao giờ nhập dở dang.

### Thêm ảnh khi nhập hàng (mọi người)
- Chọn mặt hàng xong, bên dưới có nút **Chụp ảnh** (điện thoại, máy tính bảng) và **Chọn ảnh**. Tải xong là lưu luôn, không cần bấm thêm gì. Hàng chưa có ảnh thì khung này có màu vàng để nhắc.
- Hàng **mới, chưa có trong danh sách**: ông chủ / quản trị bấm **Tạo mặt hàng**, chụp ảnh, điền tên, loại và đơn vị rồi bấm **Lưu và chọn mặt hàng này**. Phiếu đang làm vẫn giữ nguyên. Nhân viên thì nhờ quản trị tạo.
- Hộp xác nhận có ảnh từng món, hãy nhìn ảnh và số lượng trước khi xác nhận.

## E2d2. Thêm ảnh cho hàng đã có (mọi người)
Mở mặt hàng → **Chụp ảnh** hoặc **Chọn ảnh** ngay dưới ảnh. Mỗi mặt hàng tối đa 8 ảnh. Xoá ảnh hoặc đổi ảnh chính: ông chủ / quản trị vào **Sửa mặt hàng**.
Muốn biết hàng nào còn thiếu ảnh: ông chủ / quản trị vào Tìm hàng, bấm **Chưa có ảnh**.

## E2e. Chuyển vị trí & kiểm kê
- **Chuyển** (mọi người): ở dòng vị trí → chọn vị trí đến (vd chuyển từ Kho 2 về Kho 1) → số lượng → **Xác nhận chuyển**.
- **Kiểm kê** (ông chủ, quản trị): ở dòng vị trí → nhập **số đếm thực tế** → hệ thống báo thừa/thiếu → ghi **lý do** (bắt buộc) → **Lưu số kiểm kê**. Tìm thấy hàng ở chỗ chưa ghi: **Kiểm kê ở vị trí khác**.

## E3. Thêm / sửa mặt hàng (ông chủ, quản trị)

**Tìm hàng → Thêm mặt hàng**, hoặc trong trang mặt hàng bấm **Sửa mặt hàng**. Form có 5 phần; **chỉ phần 2 là bắt buộc**, nhưng nên có ảnh ở phần 1:

| Phần | Nội dung | Ví dụ (van một chiều Φ8) |
|---|---|---|
| 1. Hình ảnh | **Chọn ảnh** hoặc **Chụp ảnh** (điện thoại). Tối đa 8 ảnh, ảnh viền xanh là ảnh chính; **Đặt chính**, ← → để đổi thứ tự, 🗑 để bỏ | Ảnh sản phẩm, ảnh phiếu thông số |
| 2. Thông tin chính | Tên, loại hàng, đơn vị, mã nội bộ (bấm **Gợi ý mã tự động**), mã hãng, thương hiệu, xuất xứ, vật liệu, tiêu chuẩn | Van một chiều nối nhanh Φ8–Φ8 · Van · Cái · Nhựa PTFE · Tiêu chuẩn Đức |
| 3. Thông số kỹ thuật | Đầu nối 1 & 2, áp suất tối đa, **nhiệt độ làm việc** (thấp nhất – cao nhất), **môi chất** (bấm chọn nhiều), thông số riêng theo loại hàng | Φ8 / Φ8 · -190 đến 280 °C · Axit, Kiềm, Hoá chất ăn mòn · Cỡ lục giác 19 |
| 4. Kích thước & khối lượng | Dài × rộng × cao (mm), nặng (gam) của **1 đơn vị** | 78 × 24 mm |
| 5. Mô tả & quản lý | Mô tả chi tiết, **tồn tối thiểu** (để báo sắp hết), ghi chú nội bộ | Tồn tối thiểu 5 |

> Hàng có **thông số lạ** không có ô sẵn (vd "Kích thước lục giác", "Số vòng ren")? Ở phần 3 bấm **Thêm thông số khác** → ghi Tên – Giá trị; hoặc ghi vào **Mô tả**. Cả hai đều tìm kiếm được.

Bấm **Lưu mặt hàng** (thanh dưới cùng). Bấm **Huỷ** sẽ bỏ cả ảnh vừa tải.

> **Xuất xứ** = nước sản xuất. **Tiêu chuẩn** = chuẩn chất lượng in trên hàng (vd hàng sản xuất ở Trung Quốc nhưng ghi "Tiêu chuẩn Đức"). Nên điền riêng hai ô này.

**Ngừng kinh doanh**: trong trang mặt hàng → nút **Ngừng kinh doanh** (ẩn khỏi tìm kiếm, giữ lịch sử). Không có nút xoá mặt hàng.

### Kích thước kệ
Kho & Kệ → bấm kệ → **Sửa kệ / số tầng** → điền chiều ngang, sâu, cao và **tải trọng tối đa** mỗi tầng. Dùng để sau này cảnh báo khi cất hàng quá dài / quá nặng.

## E4. Thông báo & tự cập nhật
- **Số tồn tự cập nhật**: khi người khác nhập/lấy/chuyển hàng, trang Tìm hàng, trang mặt hàng và Kho & Kệ tự đổi số sau khoảng 1–2 giây, không cần tải lại.
- **Chuông 🔔** (ông chủ, quản trị — góc trên bên phải): số đỏ = thông báo chưa đọc. Có thông báo khi nhân viên **lấy hàng**, **nhập phiếu**, khi hàng **sắp hết** (≤ tồn tối thiểu) và khi có **kiểm kê**. Thông báo mới cũng hiện ô nhỏ ở đầu màn hình. Bấm vào thông báo để mở mặt hàng; **Đã đọc hết** để xoá số đỏ.

## E5. Lịch sử và huỷ thao tác ghi nhầm
Menu **Lịch sử** (mặc định 30 ngày gần nhất). Lọc theo loại thao tác, ngày, mặt hàng; quản lý lọc thêm theo **người làm**. Muốn xem riêng một mặt hàng: mở trang mặt hàng → **Lịch sử mặt hàng này**.

**Huỷ thao tác ghi nhầm** (ông chủ, quản trị):
1. Bấm **Huỷ** ở dòng ghi nhầm.
2. Đọc dòng xanh cho biết sẽ xảy ra gì, vd *"Trả lại 5 cái vào K1-A-01-T2"*.
3. Ghi **lý do** → **Huỷ thao tác**.

Dòng cũ không bị xoá mà có nhãn **Đã huỷ**, kèm một dòng **Huỷ thao tác** mới. Mỗi dòng chỉ huỷ được một lần. Không huỷ được lần nhập nếu hàng đó đã bị lấy bớt.

## E6. Báo cáo và xuất Excel (ông chủ, quản trị)
- **Ô số liệu**: mặt hàng đang bán, hết hàng, sắp hết, nhập và lấy hôm nay. Thao tác đã huỷ không được tính.
- **Biểu đồ**: chọn 7 / 30 / 90 ngày. Chạm vào cột để xem số của ngày đó, hoặc mở **Xem dạng bảng số**.
- **Cần nhập thêm**: hàng đã hết hoặc sắp hết, bấm **Nhập** để mở phiếu nhập điền sẵn mặt hàng.
- **Xuất Excel**: *Tồn kho* (tổng tồn và tồn từng vị trí) hoặc *Nhập / xuất* theo khoảng ngày.

## F. Danh mục hàng hoá (ông chủ, quản trị)

Menu **Kho & Kệ** → nút **Danh mục hàng hoá** (góc trên bên phải).

Các thẻ: **Loại hàng · Thương hiệu · Vật liệu · Xuất xứ · Đơn vị tính · Nhà cung cấp**. Đã có sẵn dữ liệu mẫu (Swagelok, Hy-Lok, Parker…, Inox 304/316/316L…, Mỹ, Hàn Quốc, Nhật…).

- **Thêm**: chọn thẻ → nút **Thêm …** góc phải.
- **Sửa**: nút **Sửa** cuối mỗi dòng.
- **Xoá** *(chỉ ông chủ)*: chỉ hiện khi cột *Sử dụng* ghi **Chưa dùng**. Mục đã có mặt hàng dùng thì không xoá được.

### Loại hàng và thông số riêng
Mỗi loại hàng có **thông số kỹ thuật riêng** — khi thêm mặt hàng thuộc loại đó, form sẽ hiện đúng các ô này.
Ví dụ loại **Van** có: Loại van (chọn), Kiểu kết nối, Áp suất tối đa (bar), Nhiệt độ (°C)…

Sửa loại hàng → phần **Thông số kỹ thuật riêng**:
1. **Thêm thông số** → gõ tên (vd `Áp suất tối đa`).
2. Chọn kiểu: **Chữ**, **Số**, hoặc **Chọn từ danh sách**.
3. Ô **Đơn vị** (vd `bar`, `mm`) — không bắt buộc.
4. Kiểu *Chọn từ danh sách*: gõ các lựa chọn cách nhau bằng dấu phẩy, vd `Van bi, Van kim, Van một chiều`.
5. **Lên / Xuống** để đổi thứ tự, **Bỏ** để xoá thông số → **Lưu**.

**Đơn vị tính**: chọn *Cho nhập số lẻ* với đơn vị như **mét** (lấy 2,5 m ống); *Chỉ số nguyên* với **cái, bộ, cây**.
