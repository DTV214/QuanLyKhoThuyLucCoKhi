import { NextResponse } from "next/server";
import { searchOnServer } from "@/features/search/queries";
import { searchFiltersSchema } from "@/features/search/schemas";
import { authorizeAction } from "@/server/auth/guard";

const NO_STORE = { "Cache-Control": "private, no-store" };

/** GET /api/hang-hoa/tim?q=... → tìm trên máy chủ (dự phòng: kho trên 5.000 mặt hàng hoặc chưa tải được danh sách) */
export async function GET(request: Request) {
  if (!(await authorizeAction())) return NextResponse.json({ error: "Hãy đăng nhập lại" }, { status: 401, headers: NO_STORE });
  const filters = searchFiltersSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
  try {
    return NextResponse.json(await searchOnServer(filters), { headers: NO_STORE });
  } catch (e) {
    console.error("[hang-hoa.tim]", e);
    return NextResponse.json({ error: "Không tìm được, vui lòng thử lại" }, { status: 500, headers: NO_STORE });
  }
}
