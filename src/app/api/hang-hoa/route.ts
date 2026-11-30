import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeAction } from "@/server/auth/guard";
import { streamResponse } from "@/server/stream-response";
import { createServerSupabase } from "@/server/supabase/server";

const idsSchema = z.array(z.uuid()).min(1).max(100);
const NO_STORE = { "Cache-Control": "private, no-store" };

/**
 * GET /api/hang-hoa           → toàn bộ danh sách gọn + lựa chọn bộ lọc (tìm ngay trên máy)
 * GET /api/hang-hoa?ids=a,b   → chỉ các mặt hàng vừa thay đổi
 */
export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("ids");
  const ids = raw === null ? null : idsSchema.safeParse(raw.split(","));
  if (ids && !ids.success) return NextResponse.json({ error: "Mã mặt hàng không hợp lệ" }, { status: 400 });

  const supabase = await createServerSupabase();
  // Chạy song song: database tự áp dụng phân quyền (RLS), không phụ thuộc kết quả kiểm tra bên trái
  const [user, { data, error }] = await Promise.all([authorizeAction(), supabase.rpc("fn_catalog", { p_ids: ids?.data ?? null })]);
  if (!user) return NextResponse.json({ error: "Hãy đăng nhập lại" }, { status: 401, headers: NO_STORE });
  if (error) {
    console.error("[hang-hoa]", error.message);
    return NextResponse.json({ error: "Không tải được danh sách hàng" }, { status: 500, headers: NO_STORE });
  }
  // Danh sách lớn có thể vượt 4,5 MB → trả từng phần
  return streamResponse(new TextEncoder().encode(JSON.stringify(data)), { ...NO_STORE, "Content-Type": "application/json; charset=utf-8" });
}
