import { buildMovementsWorkbook, buildStockWorkbook } from "@/features/reports/excel";
import { getMovementsExport, getStockExport } from "@/features/reports/queries";
import { exportRangeSchema } from "@/features/reports/schemas";
import { todayISO } from "@/lib/date";
import { MANAGER_ROLES } from "@/lib/roles";
import { authorizeAction } from "@/server/auth/guard";
import { streamResponse } from "@/server/stream-response";
import { TooManyRowsError } from "@/server/supabase/fetch-all";

/** Tối đa 60 giây cho báo cáo lớn (Vercel) */
export const maxDuration = 60;

const text = (message: string, status: number) =>
  new Response(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

/**
 * GET /api/bao-cao/ton-kho            → Excel tồn kho hiện tại
 * GET /api/bao-cao/nhap-xuat?tu=&den= → Excel nhập / xuất theo khoảng ngày
 * Là Route Handler (không phải Server Action) vì trình duyệt cần tải về một tệp.
 */
export async function GET(request: Request, { params }: { params: Promise<{ loai: string }> }) {
  if (!(await authorizeAction(MANAGER_ROLES))) return text("Chỉ ông chủ hoặc quản trị được xuất báo cáo", 403);
  const { loai } = await params;

  try {
    if (loai === "ton-kho") {
      return file(await buildStockWorkbook(await getStockExport()), `ton-kho-${todayISO()}.xlsx`);
    }
    if (loai === "nhap-xuat") {
      const query = Object.fromEntries(new URL(request.url).searchParams);
      const parsed = exportRangeSchema.safeParse(query);
      if (!parsed.success) return text(parsed.error.issues[0]?.message ?? "Khoảng ngày không hợp lệ", 400);
      const { tu, den } = parsed.data;
      return file(await buildMovementsWorkbook(await getMovementsExport(tu, den)), `nhap-xuat-${tu}-den-${den}.xlsx`);
    }
    return text("Không có loại báo cáo này", 404);
  } catch (e) {
    if (e instanceof TooManyRowsError) return text("Quá nhiều dữ liệu để xuất một lần. Hãy chọn khoảng ngày ngắn hơn.", 413);
    console.error("[bao-cao]", e);
    return text("Không xuất được báo cáo, vui lòng thử lại", 500);
  }
}

function file(data: ArrayBuffer | Uint8Array, name: string) {
  return streamResponse(new Uint8Array(data), {
    "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "Content-Disposition": `attachment; filename="${name}"`,
    "Cache-Control": "no-store",
  });
}
