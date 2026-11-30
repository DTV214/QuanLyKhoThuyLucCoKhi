# Kho Công ty Thành Danh VMC

Web app nội bộ quản lý kho linh kiện thủy lực, khí nén, cơ khí — Next.js 15 + Supabase + Cloudinary.

Đây là GitHub quản lý kho của Công ty Thành Danh VMC.

## Bắt đầu
1. Cài Node.js ≥ 20, rồi `npm install`.
2. `copy .env.example .env.local` và điền khoá (Supabase URL, anon key, service role key, DATABASE_URL).
3. `npm run db:migrate` — tạo bảng, hàm, phân quyền và dữ liệu mẫu trên Supabase (xem `docs/02-DATABASE.md`).
   Trong Supabase → Authentication → Sign In / Providers → Email: **tắt "Allow new users to sign up"**.
4. `npm run seed:owner` — tạo tài khoản Ông chủ. (Cần đổi quyền một tài khoản đã có: `npm run set-role -- <email> owner "Họ tên"`.)
5. `npm run dev` → http://localhost:3000

## Tài liệu
- `CLAUDE.md` — quy ước code (cho người và AI)
- `docs/00-TONG-QUAN.md` — nghiệp vụ, thuật ngữ
- `docs/01-KIEN-TRUC.md` — kiến trúc
- `docs/02-DATABASE.md` — bảng, RPC, RLS
- `docs/03-PHAN-QUYEN.md` — phân quyền
- `docs/04-API.md` — Server Actions
- `docs/05-HUONG-DAN-NODEJS.md` — Node.js cho người mới
- `docs/06-HUONG-DAN-SU-DUNG.md` — **hướng dẫn cài đặt, đăng nhập và thao tác**
- `docs/08-DUA-LEN-VERCEL.md` — **đưa web lên Vercel**
- `docs/07-LO-TRINH.md` — lộ trình, chuẩn responsive, kế hoạch trợ lý AI
