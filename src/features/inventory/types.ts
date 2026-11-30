/** Một vị trí (tầng kệ) đang dùng được, có đường dẫn dễ đọc */
export type LocationOption = {
  id: string;
  code: string;
  /** "Kho 1 – Trong nhà › Khu A › Kệ 01 › Tầng 2" */
  path: string;
  /** Nhóm hiển thị: "Kho 1 – Trong nhà · Khu A – Fitting" */
  group: string;
  rackId: string;
  /** K1-A-01 */
  rackCode: string;
  /** Tên gợi nhớ của kệ, vd "Kệ to gần cửa" */
  rackName: string | null;
  /** Ghi chú kệ */
  rackNote: string | null;
  level: number;
  bin: number | null;
};

export type StockRow = {
  location_id: string;
  code: string;
  warehouse: string;
  zone: string;
  rack: string;
  rack_name?: string | null;
  level: number;
  quantity: number;
};

export type ProductLite = {
  id: string;
  name: string;
  sku: string;
  unitName: string;
  allowDecimal: boolean;
  imageUrl: string | null;
};
