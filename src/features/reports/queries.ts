import "server-only";

import { createServerSupabase } from "@/server/supabase/server";
import { fetchAll } from "@/server/supabase/fetch-all";

export type Summary = {
  products_active: number;
  out_of_stock: number;
  low_stock: number;
  locations_used: number;
  today_in_docs: number;
  today_in_lines: number;
  today_out_count: number;
  today_out_people: number;
};
export type DailyRow = { day: string; inCount: number; outCount: number };
export type TopOutRow = { id: string; sku: string; name: string; unit: string; totalOut: number; times: number; totalNow: number };
export type LowStockRow = { id: string; sku: string; name: string; unit: string; total: number; minStock: number };

export const LOW_STOCK_LIMIT = 50;

/** Toàn bộ số liệu trang Báo cáo. Thao tác đã huỷ không được tính (làm trong database). */
export async function getReport(from: string, to: string) {
  const supabase = await createServerSupabase();
  const [summary, daily, top, low] = await Promise.all([
    supabase.rpc("fn_report_summary"),
    supabase.rpc("fn_report_daily", { p_from: from, p_to: to }),
    supabase.rpc("fn_report_top_out", { p_from: from, p_to: to, p_limit: 10 }),
    supabase.rpc("fn_report_low_stock", { p_limit: LOW_STOCK_LIMIT }),
  ]);
  const err = summary.error ?? daily.error ?? top.error ?? low.error;
  if (err) throw new Error(`Không tải được báo cáo: ${err.message}`);

  type Row = Record<string, string | number>;
  return {
    summary: summary.data as Summary,
    daily: ((daily.data ?? []) as Row[]).map(
      (r): DailyRow => ({ day: String(r.day), inCount: Number(r.in_count), outCount: Number(r.out_count) }),
    ),
    top: ((top.data ?? []) as Row[]).map(
      (r): TopOutRow => ({
        id: String(r.product_id),
        sku: String(r.sku),
        name: String(r.name),
        unit: String(r.unit_name),
        totalOut: Number(r.total_out),
        times: Number(r.times),
        totalNow: Number(r.total_now),
      }),
    ),
    low: ((low.data ?? []) as Row[]).map(
      (r): LowStockRow => ({
        id: String(r.product_id),
        sku: String(r.sku),
        name: String(r.name),
        unit: String(r.unit_name),
        total: Number(r.total),
        minStock: Number(r.min_stock),
      }),
    ),
  };
}

// ---------- Dữ liệu xuất Excel ----------

type Named = { name: string } | null;
export type StockExportRow = {
  id: string;
  sku: string;
  part_number: string | null;
  name: string;
  size: string | null;
  min_stock: number;
  is_active: boolean;
  categories: Named;
  brands: Named;
  materials: Named;
  countries: Named;
  units: Named;
};
export type InventoryExportRow = {
  product_id: string;
  location_id: string;
  quantity: number;
  locations: { code: string; racks: { name: string | null; zones: { name: string; warehouses: { name: string } } } };
};

/** Mọi mặt hàng (kể cả hết hàng; hàng ngừng kinh doanh chỉ lấy khi còn tồn) + tồn từng vị trí */
export async function getStockExport() {
  const supabase = await createServerSupabase();
  const [products, inventory] = await Promise.all([
    fetchAll<StockExportRow>((a, b) =>
      supabase
        .from("products")
        .select("id, sku, part_number, name, size, min_stock, is_active, categories(name), brands(name), materials(name), countries(name), units(name)")
        .order("sku")
        .range(a, b),
    ),
    fetchAll<InventoryExportRow>((a, b) =>
      supabase
        .from("inventory")
        .select("product_id, location_id, quantity, locations(code, racks(name, zones(name, warehouses(name))))")
        .gt("quantity", 0)
        .order("product_id")
        .order("location_id")
        .range(a, b),
    ),
  ]);

  const byProduct = new Map<string, InventoryExportRow[]>();
  for (const r of inventory) byProduct.set(r.product_id, [...(byProduct.get(r.product_id) ?? []), r]);
  return products.filter((p) => p.is_active || byProduct.has(p.id)).map((p) => ({ product: p, stock: byProduct.get(p.id) ?? [] }));
}

export type MovementExportRow = {
  id: number;
  type: string;
  quantity: number;
  movement_date: string;
  created_at: string;
  note: string | null;
  reverses_id: number | null;
  product: { sku: string; name: string; units: Named } | null;
  from_loc: { code: string } | null;
  to_loc: { code: string } | null;
  user: { full_name: string } | null;
  doc: { doc_no: string; reference_no: string | null; suppliers: Named } | null;
};

export async function getMovementsExport(from: string, to: string) {
  const supabase = await createServerSupabase();
  const [rows, reversals] = await Promise.all([
    fetchAll<MovementExportRow>((a, b) =>
      supabase
        .from("stock_movements")
        .select(
          `id, type, quantity, movement_date, created_at, note, reverses_id,
           product:products!stock_movements_product_id_fkey(sku, name, units(name)),
           from_loc:locations!stock_movements_from_location_id_fkey(code),
           to_loc:locations!stock_movements_to_location_id_fkey(code),
           user:profiles!stock_movements_user_id_fkey(full_name),
           doc:stock_documents!stock_movements_document_id_fkey(doc_no, reference_no, suppliers(name))`,
        )
        .gte("movement_date", from)
        .lte("movement_date", to)
        .order("id")
        .range(a, b),
    ),
    // Phiếu đảo có thể được tạo SAU khoảng ngày đang xuất → lấy tất cả phiếu đảo
    fetchAll<{ reverses_id: number }>((a, b) =>
      supabase.from("stock_movements").select("reverses_id").not("reverses_id", "is", null).order("id").range(a, b),
    ),
  ]);
  return { rows, reversed: new Set(reversals.map((r) => r.reverses_id)) };
}
