/** Một mặt hàng trong danh sách gọn tải từ /api/hang-hoa (hàm SQL fn_catalog) */
export type CatalogItem = {
  id: string;
  sku: string;
  partNumber: string | null;
  name: string;
  imageUrl: string | null;
  categoryId: string;
  brandId: string | null;
  materialId: string | null;
  countryId: string | null;
  unitId: string;
  connectionA: string | null;
  connectionB: string | null;
  tempMin: number | null;
  tempMax: number | null;
  media: string[];
  minStock: number;
  total: number;
  /** vị trí đang có hàng, nhiều nhất trước */
  locations: { id: string; code: string; quantity: number; warehouseId: string }[];
  /** kho đang hoặc đã từng chứa hàng này */
  warehouseIds: string[];
  /** chữ để tìm (đã bỏ dấu ở database) */
  text: string;
};

type Named = { id: string; name: string };
export type CatalogOptions = {
  categories: (Named & { code: string; parentId: string | null })[];
  brands: Named[];
  materials: Named[];
  countries: Named[];
  units: (Named & { code: string; allowDecimal: boolean })[];
  warehouses: Named[];
};

export type CatalogResponse = { count: number; items: CatalogItem[] | null; options: CatalogOptions | null };

/** Mặt hàng để hiển thị ở mọi nơi tìm kiếm (thẻ, ô chọn hàng, tìm nhanh) */
export type SearchItem = {
  id: string;
  sku: string;
  name: string;
  imageUrl: string | null;
  unitName: string;
  allowDecimal: boolean;
  /** tổng tồn (chỉ tính kho đang lọc, nếu có lọc kho) */
  totalQuantity: number;
  locations: { id: string; code: string; quantity: number }[];
  minStock: number;
  categoryName: string;
  brandName: string | null;
  materialName: string | null;
  countryName: string | null;
  connectionA: string | null;
  connectionB: string | null;
  tempMin: number | null;
  tempMax: number | null;
};

export type SearchResult = { items: SearchItem[]; total: number; /** kết quả gần đúng (đoán lỗi gõ) */ approximate: boolean };

export const FILTER_KEYS = ["kho", "loai", "hang", "vatlieu", "xuatxu", "moichat", "nhietdo", "daunoi", "conhang", "saphet", "chuaanh"] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];
export type Filters = { q?: string } & Partial<Record<FilterKey, string>>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID: Record<FilterKey, (v: string) => boolean> = {
  kho: (v) => UUID.test(v),
  loai: (v) => UUID.test(v),
  hang: (v) => UUID.test(v),
  vatlieu: (v) => UUID.test(v),
  xuatxu: (v) => UUID.test(v),
  moichat: (v) => v.length <= 40,
  nhietdo: (v) => Number.isFinite(Number(v)) && Number(v) >= -273 && Number(v) <= 2000,
  daunoi: (v) => v.length <= 40,
  conhang: (v) => v === "1",
  saphet: (v) => v === "1",
  chuaanh: (v) => v === "1",
};

/** Đọc bộ lọc từ URL, bỏ qua giá trị sai (cùng quy tắc với searchFiltersSchema ở máy chủ) */
export function readFilters(params: { get(key: string): string | null }): Filters {
  const f: Filters = {};
  const q = params.get("q")?.trim();
  if (q) f.q = q.slice(0, 100);
  for (const key of FILTER_KEYS) {
    const v = params.get(key)?.trim();
    if (v && VALID[key](v)) f[key] = v;
  }
  return f;
}
