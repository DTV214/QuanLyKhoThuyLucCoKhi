# CLAUDE.md — Kho Công ty Thành Danh VMC

Web app nội bộ quản lý kho linh kiện thủy lực / khí nén / cơ khí (ống, co nối, hạt bắp, con tán, van…).
2 kho: **Kho 1 – Trong nhà** (`K1`) và **Kho 2 – Kho lớn** (`K2`). Người dùng chính là người lớn tuổi → **đơn giản trước, đẹp sau**.

Đọc thêm trước khi code: `docs/00-TONG-QUAN.md` → `docs/01-KIEN-TRUC.md` → `docs/02-DATABASE.md` → `docs/03-PHAN-QUYEN.md`. Lộ trình & việc tiếp theo: `docs/07-LO-TRINH.md`.

## Công nghệ
- Next.js 15 App Router + TypeScript (strict). BE = Server Actions + Route Handlers chạy Node.js trong cùng project.
- Supabase: Postgres + Auth (email/mật khẩu, **không** OAuth, **không** đăng ký công khai) + Realtime + RLS.
- Cloudinary: ảnh sản phẩm (upload có chữ ký từ server).
- UI: shadcn/ui (radix-nova) là chuẩn. Magic UI / Aceternity / React Bits chỉ để trang trí (login, banner) → đặt trong `src/components/magic/`.
- Zod validate mọi input ở **server** (bắt buộc); client chỉ báo lỗi sớm, hằng số dùng ở client để trong `constants.ts` (không kéo Zod theo). Dữ liệu đọc ở Server Component (`queries.ts`), làm mới bằng `revalidatePath` / `router.refresh()`. `sonner` cho toast.
- **Tìm hàng chạy ngay trên máy người dùng** (`src/lib/catalog/`, xem `src/features/search/CLAUDE.md`).
- Không thêm thư viện JavaScript phía client khi CSS / API có sẵn làm được. Thứ nặng (realtime, hộp thoại) tải sau bằng `next/dynamic`.

## Lệnh
- `npm run dev` — chạy dev (http://localhost:3000)
- `npm run build:check` / `npm run lint` / `npm run typecheck`. **Không chạy `npm run build` khi dev đang chạy** (chung `.next`, hỏng cả hai).
- `npm run check:size` — sau `build:check`: báo lỗi khi trang nào nặng quá (`/tim-hang` ≤ 250 kB JavaScript). `npm run test:search` — kiểm tra bộ tìm kiếm.
- `npm run db:migrate` — do người dùng tự chạy (cần mật khẩu database)
- `npm run db:types` — sinh `src/types/database.ts` từ Supabase (cần Supabase CLI + `SUPABASE_PROJECT_ID`)

## Cấu trúc (feature-based)
```
src/app/         chỉ routing + layout, KHÔNG chứa logic nghiệp vụ
src/features/X/  components/ actions.ts (server) queries.ts schemas.ts constants.ts hooks/ CLAUDE.md
src/server/      code chỉ chạy server: supabase admin, guard quyền, cloudinary
src/lib/         tiện ích dùng chung (client + server), supabase browser client, catalog/ (danh sách + tìm trên máy)
src/components/  ui/ (shadcn, không sửa tay trừ khi cần) · magic/ · layout/ · common/
supabase/        migrations/*.sql, seed.sql
docs/            tài liệu cho người và cho AI
```

## Quy tắc bắt buộc
1. **Không bao giờ UPDATE bảng `inventory` trực tiếp.** Mọi thay đổi số lượng đi qua RPC Postgres: `fn_create_receipt` (nhập), `fn_stock_out`, `fn_transfer`, `fn_adjust`, `fn_reverse_movement`.
2. `stock_movements` và `audit_logs` chỉ INSERT — không sửa, không xoá. Sửa sai bằng **phiếu đảo** (`fn_reverse_movement`).
3. Page/layout: `await requireUser()` / `await requireRole([...])` (redirect). Server Action: `const actor = await authorizeAction([...]); if (!actor) return fail(...)` rồi `schema.safeParse(input)` (`src/server/auth/guard.ts`).
4. File trong `src/server/**` có `import "server-only"`. `SUPABASE_SERVICE_ROLE_KEY`, `CLOUDINARY_API_SECRET` chỉ được đọc ở đây.
5. **Không dùng file gộp `index.ts`** (nó kéo cả code không dùng vào trang, làm web nặng). Import thẳng đúng file: `@/features/<x>/components/<file>`, `/constants`, `/format`, `/actions`; `/queries` và `/schemas` (trừ `import type`) chỉ dùng ở code server.
6. Toàn bộ chữ trên giao diện là **tiếng Việt**. Route dùng tiếng Việt không dấu (`/tim-hang`, `/nhap-hang`).
7. UX cho người lớn tuổi: chữ ≥ 16px, nút chính `size="lg"` (cao ≥ 44px), icon luôn đi kèm chữ, mọi thao tác trừ kho phải có hộp xác nhận hiển thị rõ **vị trí + số lượng + tồn còn lại**.
8. Ngày nhập/xuất mặc định **hôm nay** (`todayISO()` trong `src/lib/date.ts`, múi giờ Asia/Ho_Chi_Minh).
9. Số lượng là `numeric(14,3)` (ống tính theo mét có lẻ); hiển thị bằng `formatQty()`.
10. Server Action trả về `ActionResult<T>` (`src/lib/action-result.ts`), không throw lỗi ra client.
11. **Responsive là điều kiện xong** của mọi trang: kiểm tra 375px / 768px / 1280px theo mục R trong `docs/07-LO-TRINH.md` (không cuộn ngang, bảng → thẻ dưới 768px, vùng chạm ≥ 44px, hộp thoại vừa màn hình điện thoại).
12. Trợ lý AI (GĐ 8) chỉ có tool **đọc**; mọi câu trả lời kỹ thuật kèm dòng lưu ý "thông tin do AI viết, kiểm tra catalogue/Google".
13. **Hàm SQL mới**: luôn `revoke execute ... from public, anon, authenticated` rồi chỉ `grant ... to authenticated` nếu giao diện cần gọi. Supabase tự cấp quyền gọi hàm cho `authenticated`, chỉ revoke `public, anon` là chưa đủ (lỗ hổng đã vá ở migration 008). Số lượng phải qua `fn_check_number` / `fn_validate_qty` (chặn `NaN`).
14. Supabase trả **tối đa 1.000 dòng** mỗi lần đọc mà không báo. Bảng có thể lớn (mặt hàng, vị trí, lịch sử) thì dùng `fetchAll()` (`src/server/supabase/fetch-all.ts`) hoặc phân trang. Không bao giờ dựa vào danh sách có thể bị cắt để quyết định **xoá**.
15. Bộ lọc trên URL dùng `useUrlFilters()` (riêng Tìm hàng: `SearchView` ghi URL mà không gọi máy chủ); chuyển hướng theo tham số người dùng dùng `safePath()`; lấy ngày từ thời điểm dùng `toVnDate()` (không cắt chuỗi ISO vì đó là giờ UTC).
16. Thao tác nào đổi tồn, ảnh hoặc thông tin mặt hàng phải gọi `refreshItems([id])` (`src/lib/catalog/store.ts`) ở client sau khi thành công.
17. **Ảnh:** mọi người được **thêm** (`addProductImages` → `fn_add_product_images`); xoá / đổi ảnh chính chỉ quản lý. Xoá trên Cloudinary chỉ qua `destroyUnusedImages()`; một ảnh chỉ thuộc một mặt hàng.
18. Trang đọc dữ liệu song song với kiểm tra quyền bằng `withData(requireUser(), …)`. Trả dữ liệu lớn qua API bằng `streamResponse()` (Vercel chặn phản hồi nguyên khối trên 4,5 MB).
19. Ô số không được tự xoá dấu phẩy ("1,5" → "15"). JSX trong hộp thoại **đang đóng vẫn được tính**, nên phải chịu được giá trị `null`.
20. **Không bỏ** `AvoidModuleIdZero` (`next.config.ts`) và `scripts/check-manifest.mjs` (chạy sau mỗi lần build): Next 15.5 làm mất component có mã webpack 0, khiến mọi trang sau đăng nhập lỗi 500 **chỉ trên Vercel**. Sau khi deploy phải kiểm tra web thật **khi đã đăng nhập**.

## Màu & thương hiệu
- Tên hiển thị: **Kho Công ty Thành Danh VMC**. Logo: `src/components/layout/logo.tsx`.
- Primary xanh `#1E5AA8`, sáng `#3B82F6`, nền trắng. Banner dùng class `bg-brand-gradient`.
