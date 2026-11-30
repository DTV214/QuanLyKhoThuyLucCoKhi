import "server-only";

import type { SearchItem, SearchResult } from "@/lib/catalog/types";
import { createServerSupabase } from "@/server/supabase/server";
import type { SearchFilters } from "./schemas";

type Row = {
  id: string;
  sku: string;
  name: string;
  image_url: string | null;
  category_name: string;
  brand_name: string | null;
  material_name: string | null;
  country_name: string | null;
  unit_name: string;
  connection_a: string | null;
  connection_b: string | null;
  temp_min: number | null;
  temp_max: number | null;
  min_stock: number;
  total_quantity: number;
  locations: { location_id: string; code: string; quantity: number }[] | null;
  total_count: number;
};

const num = (v: number | null) => (v === null ? null : Number(v));

/** Tìm trên máy chủ. Chỉ dùng khi kho > 5.000 mặt hàng hoặc máy người dùng chưa tải được danh sách. */
export async function searchOnServer(f: SearchFilters): Promise<SearchResult> {
  const supabase = await createServerSupabase();
  const [{ data, error }, { data: units }] = await Promise.all([
    supabase.rpc("fn_search_products", {
      p_query: f.q ?? null,
      p_warehouse_id: f.kho ?? null,
      p_category_id: f.loai ?? null,
      p_brand_id: f.hang ?? null,
      p_material_id: f.vatlieu ?? null,
      p_low_stock: f.saphet === "1",
      p_limit: f.so ?? 30,
      p_offset: 0,
      p_country_id: f.xuatxu ?? null,
      p_media: f.moichat ?? null,
      p_temperature: f.nhietdo ?? null,
      p_connection: f.daunoi ?? null,
      p_in_stock: f.conhang === "1",
    }),
    supabase.from("units").select("name, allow_decimal"),
  ]);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Row[];
  // Chỉ báo sớm trên giao diện; database vẫn là nơi quyết định số nguyên hay số lẻ
  const decimal = new Map((units ?? []).map((u) => [u.name as string, Boolean(u.allow_decimal)]));

  return {
    total: Number(rows[0]?.total_count ?? 0),
    approximate: false,
    items: rows.map(
      (r): SearchItem => ({
        id: r.id,
        sku: r.sku,
        name: r.name,
        imageUrl: r.image_url,
        unitName: r.unit_name,
        allowDecimal: decimal.get(r.unit_name) ?? false,
        totalQuantity: Number(r.total_quantity),
        locations: (r.locations ?? []).map((l) => ({ id: l.location_id, code: l.code, quantity: Number(l.quantity) })),
        minStock: Number(r.min_stock),
        categoryName: r.category_name,
        brandName: r.brand_name,
        materialName: r.material_name,
        countryName: r.country_name,
        connectionA: r.connection_a,
        connectionB: r.connection_b,
        tempMin: num(r.temp_min),
        tempMax: num(r.temp_max),
      }),
    ),
  };
}
