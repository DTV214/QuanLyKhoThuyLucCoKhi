# 05 — Node.js cho người mới (trong dự án này)

## Node.js là gì?
JavaScript bình thường chạy trong trình duyệt. **Node.js** cho JavaScript chạy trên máy chủ: đọc database, giữ bí mật (khoá API), gửi email. Next.js chạy trên Node.js, nên phần "BE" của dự án chính là các file chạy phía server của Next.js.

## Cài đặt & chạy
```powershell
node -v          # cần >= 20 (máy đang có v24)
npm install      # cài thư viện theo package.json (tạo node_modules/)
copy .env.example .env.local   # rồi điền khoá Supabase/Cloudinary
npm run dev      # mở http://localhost:3000
```
- `package.json`: danh sách thư viện + lệnh (`scripts`).
- `node_modules/`: thư viện đã tải, **không commit**.
- `.env.local`: khoá bí mật, **không commit**.

## Code nào chạy ở đâu?
| Dấu hiệu | Chạy ở | Ví dụ |
|---|---|---|
| File có `"use client"` ở đầu | Trình duyệt | nút bấm, hộp thoại, form |
| File có `"use server"` ở đầu (`actions.ts`) | **Node.js server** | `takeStock()` gọi database |
| `src/app/api/**/route.ts` | **Node.js server** | API REST `GET`/`POST` |
| `src/server/**` (có `import "server-only"`) | **Node.js server** | khoá service role, Cloudinary |
| `page.tsx` không có `"use client"` | Server (render HTML) | đọc dữ liệu rồi hiển thị |

## Một Server Action mẫu (đọc từ trên xuống)
```ts
"use server";                                       // 1. chạy trên Node.js
export async function takeStock(input: unknown) {
  if (!(await authorizeAction())) return fail("Hãy đăng nhập lại");  // 2. đã đăng nhập, đủ quyền chưa?
  const parsed = takeStockSchema.safeParse(input);  // 3. dữ liệu có hợp lệ không? (Zod)
  if (!parsed.success) return fromZodError(parsed.error);
  const supabase = await createServerSupabase();    // 4. kết nối DB bằng phiên của user
  const { data: r, error } = await supabase.rpc("fn_stock_out", { ... });  // 5. gọi DB
  if (error) return fail(mapDbError(error));        // 6. lỗi → câu tiếng Việt
  revalidatePath("/tim-hang");                      // 7. làm mới trang
  return ok(r);
}
```
Ở client chỉ cần: `const res = await takeStock({...})` — Next.js tự gửi request lên server.

## Vì sao dùng `actions.ts` mà không phải `routes/` + `controllers/`?
- **Node.js không quy định kiến trúc.** Node.js chỉ là môi trường chạy JavaScript trên máy chủ. `routes/ → controllers/ → services/` là cách sắp xếp quen thuộc của **Express / NestJS**. `actions.ts` là cách của **Next.js** (Server Actions).
- Cùng là "bấm nút → máy chủ xử lý", nhưng Server Action không phải tự viết URL, `fetch`, đổi JSON. Kiểu dữ liệu được TypeScript kiểm tra từ giao diện tới máy chủ.
- **Lưu ý:** mỗi hàm `export` trong file `"use server"` là một địa chỉ POST mà người ngoài có thể gọi. Vì vậy hàm nào cũng phải kiểm tra quyền và kiểm tra dữ liệu trước.

| Cần làm gì | Dùng |
|---|---|
| Ghi dữ liệu từ giao diện của mình | `actions.ts` |
| Đọc dữ liệu để hiện trang | `queries.ts` (gọi trong `page.tsx`) |
| Trả về tệp, hoặc cho hệ thống / app khác gọi vào | `app/api/**/route.ts` |

## Gỡ lỗi
- **Đang chạy `npm run dev` thì không chạy `npm run build`**: hai lệnh dùng chung thư mục `.next` và làm hỏng nhau (lỗi lạ như `no direct app page entry found`). Cần build thử thì dùng `npm run build:check`. Lỡ bị rồi thì tắt dev, xoá thư mục `.next`, chạy lại.
- `console.log()` trong file server → in ra **cửa sổ terminal** đang chạy `npm run dev`, không phải F12.
- `console.log()` trong file `"use client"` → in ra **F12 → Console** của trình duyệt.
- Lỗi TypeScript: `npm run typecheck`. Build thử: `npm run build:check`.

## Khi nào cần server Express riêng?
Khi có app di động/hệ thống khác gọi vào nhiều, hoặc tác vụ chạy nền dài. Lúc đó chuyển `src/server/**` + logic trong `actions.ts` sang Express; database và RPC giữ nguyên.
