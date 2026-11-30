# 01 — Kiến trúc

```
 Trình duyệt (React, shadcn)                Next.js server (Node.js)                 Supabase
┌──────────────────────────┐   form/click  ┌───────────────────────────┐  SQL/RPC  ┌──────────────────┐
│ features/*/components    │ ────────────▶ │ features/*/actions.ts     │ ────────▶ │ Postgres + RLS   │
│ router.refresh()         │ ◀──────────── │  authorizeAction → zod    │ ◀──────── │ fn_stock_* (RPC) │
└────────────┬─────────────┘  ActionResult │  → supabase.rpc(...)      │           │ Auth (bcrypt)    │
             │                             └─────────────┬─────────────┘           │ Realtime         │
             │ websocket (Realtime: inventory, notifications)                      └────────┬─────────┘
             └──────────────────────────────────────────────────────────────────────────────┘
                                                         │ ký chữ ký upload
                                                         ▼
                                                    Cloudinary (ảnh)
```

## Vì sao BE nằm trong Next.js?

- `actions.ts` có `"use server"` → hàm này **chạy trên Node.js server**, client gọi như gọi hàm bình thường. Đây là cách dễ nhất để bắt đầu với Node.js.
- `src/app/api/**/route.ts` → API REST thật (GET/POST), dùng khi cần gọi từ bên ngoài (webhook, upload).
- `src/server/**` là "tầng backend": nếu sau này tách ra Express/NestJS chỉ cần chuyển thư mục này.

## Mỗi loại file BE làm gì

| File | Vai trò | Tương đương trong Express |
| --- | --- | --- |
| `src/middleware.ts` | Chạy trước mọi trang: kiểm tra đăng nhập, làm mới phiên. Next.js 15 mặc định chạy file này bằng **Edge Runtime** (không phải Node.js đầy đủ) | `app.use(...)` |
| `features/*/actions.ts` | **Ghi** dữ liệu khi người dùng bấm nút | route + controller cho POST / PUT |
| `features/*/queries.ts` | **Đọc** dữ liệu khi mở trang | controller cho GET / repository |
| `features/*/schemas.ts` | Luật nhập liệu (Zod) | validator |
| `src/app/api/**/route.ts` | Địa chỉ HTTP thật: tải Excel, xin chữ ký tải ảnh | `router.get / router.post` |
| `src/server/**` | Phần dùng chung: kết nối Supabase, kiểm tra quyền, Cloudinary | `middlewares/`, `config/`, `services/` |
| `supabase/migrations/*.sql` | **Nghiệp vụ kho quan trọng nhất** (trừ kho, huỷ thao tác) trong 1 giao dịch | service + transaction |

Chỉ tách thêm `service.ts` khi cùng một nghiệp vụ được gọi từ **hai nơi trở lên** (vd Server Action và API cho app điện thoại). Hiện chưa có trường hợp đó.

## Dòng chảy 1 thao tác "Lấy hàng"

1. `TakeStockDialog` (client) gọi `takeStock({ productId, locationId, quantity, note, date })`.
2. `features/inventory/actions.ts`: `authorizeAction()` → `takeStockSchema.safeParse()` → `supabase.rpc("fn_stock_out", ...)`.
3. Postgres `fn_stock_out`: khoá dòng `inventory FOR UPDATE` → kiểm tra đủ hàng → trừ → ghi `stock_movements` → nếu dưới mức tối thiểu ghi `notifications`. Tất cả trong 1 transaction.
4. Supabase Realtime phát thay đổi bảng `inventory` → `RealtimeSync` ở các trình duyệt khác tải lại **đúng mặt hàng đó** (và làm mới trang nếu đang mở) → số mới hiện sau vài giây.
5. Action trả `{ ok: true, data: { remainingAtLocation, totalRemaining, locationCode } }` → toast thông báo.

## Bảo mật 3 lớp

1. `src/middleware.ts`: chưa đăng nhập → `/dang-nhap`. `requireUser()` trong layout: `must_change_password` → `/doi-mat-khau-lan-dau`.
2. Server Action và Route Handler: `authorizeAction([...])` ở dòng đầu. Server Action là một địa chỉ POST công khai, ẩn nút trên giao diện KHÔNG phải là bảo mật.
3. RLS Postgres + RPC `SECURITY DEFINER` kiểm tra role bên trong + danh sách hàm được phép gọi (migration 008). Đây là lớp quyết định, vì người dùng có thể bỏ qua Next.js và gọi thẳng API Supabase.

## Biến môi trường (`.env.local`, xem `.env.example`)

| Biến                                                                          | Ở đâu              | Ghi chú                                        |
| ------------------------------------------------------------------------------ | --------------------- | ----------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`                                                   | client+server         |                                                 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`                                              | client+server         | an toàn vì có RLS                            |
| `SUPABASE_SERVICE_ROLE_KEY`                                                  | **chỉ server** | dùng tạo tài khoản; tuyệt đối không lộ |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | server                |                                                 |
| `NEXT_PUBLIC_SITE_URL`                                                       |                       | link trong email đặt lại mật khẩu          |
