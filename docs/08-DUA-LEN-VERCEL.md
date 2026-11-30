# 08 — Đưa web lên Vercel (bản dùng thử)

Làm lần lượt từ trên xuống. Mật khẩu và khoá bí mật **chỉ bạn tự nhập**, không gửi cho ai (kể cả AI), không chụp màn hình.

## 0. Trước khi bắt đầu
- **Gói Vercel:** điều khoản của Vercel ghi gói miễn phí (Hobby) chỉ dùng cho mục đích **cá nhân hoặc phi thương mại**, và Vercel có thể tắt dự án Hobby mà không báo trước. Web này phục vụ công ty nên nhiều khả năng phải dùng gói trả phí (Pro). Hãy hỏi Vercel nếu chưa chắc (xem https://vercel.com/legal/terms, mục 4).
- **Đã chạy migration 009:** `npm run db:migrate` (chạy lại nhiều lần cũng không sao). Phải chạy **trước** khi đưa code mới lên.
- **Đã có tài khoản Ông chủ:** vào trang Người dùng, nếu chưa ai có quyền "Ông chủ" thì chạy:
  ```powershell
  npm run set-role -- email-cua-ban owner "Họ và tên"
  ```

## 1. Khoá an toàn trên Supabase (bắt buộc)
1. **Authentication → Sign In / Providers**: **tắt** "Allow new users to sign up".
   (Migration 009 là lớp bảo vệ thứ hai: nếu quên tắt, tài khoản tự đăng ký cũng bị khoá.)
2. **Đổi các khoá đã từng gửi trong chat hoặc chụp màn hình**, nếu chưa đổi: mật khẩu database, secret key của Supabase, API secret của Cloudinary, mật khẩu tài khoản ông chủ. Đổi xong nhớ cập nhật `.env.local`.

## 2. Tạo dự án trên Vercel
1. Đăng nhập https://vercel.com bằng tài khoản GitHub có kho code → **Add New → Project** → chọn `QuanLyKhoThuyLucCoKhi`.
2. Framework để **Next.js**, không đổi lệnh build. **Khoan bấm Deploy**, làm bước 3 trước.

## 3. Biến môi trường (Settings → Environment Variables)

**Cách nhanh:** chạy `npm run vercel:env -- https://ten-du-an.vercel.app` để tạo file `.env.vercel` gồm đủ 8 biến, rồi trên Vercel chọn **Import .env**, môi trường **Production**, bấm **Save**. Xong thì **xoá file** `.env.vercel`.

| Tên | Lấy ở đâu | Bí mật? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | giống `.env.local` | không |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | giống `.env.local` (publishable key) | không |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → API Keys (secret key) | **có** |
| `CLOUDINARY_CLOUD_NAME` | giống `.env.local` | không |
| `CLOUDINARY_API_KEY` | giống `.env.local` | không |
| `CLOUDINARY_API_SECRET` | Cloudinary → Settings → API Keys | **có** |
| `CLOUDINARY_FOLDER` | `kho-thanh-danh` | không |
| `NEXT_PUBLIC_SITE_URL` | địa chỉ web thật, vd `https://ten-du-an.vercel.app` (không có `/` ở cuối) | không |

- Biến bí mật: chọn kiểu **Sensitive**. **Không** thêm tiền tố `NEXT_PUBLIC_` vào biến bí mật.
- Nên chỉ đặt cho môi trường **Production**. Bản xem trước (Preview) mà có các khoá này sẽ **dùng chung dữ liệu thật**.
- **Không** đưa lên Vercel: `DATABASE_URL`, `OWNER_EMAIL`, `OWNER_PASSWORD`, `OWNER_FULL_NAME`, `SUPABASE_PROJECT_ID`. Web không cần, chỉ dùng trên máy bạn.
- Đổi biến xong phải **Redeploy** mới có hiệu lực (các biến `NEXT_PUBLIC_` được ghi vào lúc build).

Bấm **Deploy**. Chưa biết địa chỉ web thì cứ deploy lần đầu, lấy địa chỉ, điền `NEXT_PUBLIC_SITE_URL` rồi Redeploy.

## 4. Link trong email (quên mật khẩu)
Supabase → **Authentication → URL Configuration**:
- **Site URL**: địa chỉ web thật, vd `https://ten-du-an.vercel.app`
- **Redirect URLs**, thêm: `https://ten-du-an.vercel.app/auth/callback**`
- Giữ `http://localhost:3000/auth/callback**` nếu vẫn chạy thử trên máy.

Email mặc định của Supabase gửi được rất ít và chỉ để thử. Dùng thật thì cài SMTP riêng (Authentication → Emails → SMTP).

## 5. Vùng máy chủ
`vercel.json` đặt máy chủ ở **Mumbai (`bom1`)**, cùng nơi với Supabase (`ap-south-1`). Nếu không đặt, Vercel mặc định chạy ở Mỹ và mỗi thao tác phải đi vòng nửa trái đất.

Nếu sau này chuyển Supabase sang **Singapore** (`ap-southeast-1`), hãy đổi thành `"regions": ["sin1"]`. Tạo dự án Supabase mới **không** tự mang theo tài khoản và dữ liệu, nên phải lên kế hoạch chuyển và **đừng xoá dự án cũ**.

## 6. Kiểm tra sau khi lên mạng
- [ ] Mở trang khi chưa đăng nhập → về trang Đăng nhập.
- [ ] Đăng nhập đúng tên, đúng quyền.
- [ ] Gõ `van phi8` → ra ngay.
- [ ] Bấm **Nhập hàng** từ menu; chụp / chọn ảnh bằng **điện thoại thật** (iPhone và Android).
- [ ] Hai máy cùng mở Tìm hàng, một máy lấy hàng → máy kia tự đổi số. Nếu bạn là quản lý và người khác lấy hàng thì chuông báo.
- [ ] **Người dùng → Thêm tài khoản** nhân viên: đúng họ tên, đúng quyền, đăng nhập và đổi mật khẩu lần đầu được.
- [ ] **Quên mật khẩu**: link trong email mở đúng web và đặt lại được.
- [ ] Báo cáo: tải được 2 file Excel.
- [ ] Khoá thử một tài khoản nhân viên: tài khoản đó bị đưa về trang Đăng nhập, không quay vòng.

## 7. Khi gặp lỗi
Ghi lại: **giờ xảy ra, trang đang mở, việc vừa bấm, ảnh chụp màn hình** (che thông tin riêng). Lỗi phía máy chủ xem ở Vercel → dự án → **Logs**.

Bản mới bị lỗi: Vercel → **Deployments** → chọn bản cũ chạy tốt → **Promote / Rollback**. Cách này chỉ đưa **code** về bản cũ, không đổi dữ liệu. **Không quay về bản trước giai đoạn 7.5**: sau migration 009, bản đó tạo tài khoản mới sẽ bị khoá.

Mỗi lần đẩy code lên nhánh `main`, Vercel tự đưa bản mới lên.
