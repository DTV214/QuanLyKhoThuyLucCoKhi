import "server-only";

import ExcelJS from "exceljs";
import { formatDate, formatDateTime } from "@/lib/date";
import type { getMovementsExport, getStockExport } from "./queries";

const TYPE_LABEL: Record<string, string> = {
  IN: "Nhập",
  OUT: "Lấy",
  TRANSFER: "Chuyển",
  ADJUST: "Kiểm kê",
  REVERSAL: "Huỷ thao tác",
};

/** Trang tính: dòng tiêu đề xanh, cố định khi cuộn, có sẵn bộ lọc của Excel */
function addSheet(wb: ExcelJS.Workbook, name: string, columns: Partial<ExcelJS.Column>[]) {
  const ws = wb.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = columns;
  const head = ws.getRow(1);
  head.font = { bold: true, color: { argb: "FFFFFFFF" } };
  head.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E5AA8" } };
  head.height = 24;
  head.alignment = { vertical: "middle" };
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };
  return ws;
}

const QTY = { numFmt: "#,##0.###" };

export async function buildStockWorkbook(items: Awaited<ReturnType<typeof getStockExport>>) {
  const wb = new ExcelJS.Workbook();
  const total = addSheet(wb, "Tổng tồn", [
    { header: "Mã hàng", key: "sku", width: 24 },
    { header: "Tên hàng", key: "name", width: 42 },
    { header: "Loại", key: "category", width: 20 },
    { header: "Thương hiệu", key: "brand", width: 18 },
    { header: "Mã hãng", key: "part", width: 18 },
    { header: "Vật liệu", key: "material", width: 16 },
    { header: "Xuất xứ", key: "country", width: 14 },
    { header: "Cỡ", key: "size", width: 14 },
    { header: "Tổng tồn", key: "total", width: 12, style: QTY },
    { header: "Đơn vị", key: "unit", width: 10 },
    { header: "Tồn tối thiểu", key: "min", width: 14, style: QTY },
    { header: "Tình trạng", key: "status", width: 18 },
  ]);
  const detail = addSheet(wb, "Theo vị trí", [
    { header: "Mã hàng", key: "sku", width: 24 },
    { header: "Tên hàng", key: "name", width: 42 },
    { header: "Mã vị trí", key: "code", width: 18 },
    { header: "Kho", key: "warehouse", width: 22 },
    { header: "Khu vực", key: "zone", width: 28 },
    { header: "Tên kệ", key: "rack", width: 24 },
    { header: "Số lượng", key: "qty", width: 12, style: QTY },
    { header: "Đơn vị", key: "unit", width: 10 },
  ]);

  for (const { product: p, stock } of items) {
    // Cộng theo phần nghìn để tránh sai số số lẻ (0,1 + 0,2)
    const sum = stock.reduce((a, s) => a + Math.round(Number(s.quantity) * 1000), 0) / 1000;
    const min = Number(p.min_stock);
    const unit = p.units?.name ?? "";
    total.addRow({
      sku: p.sku,
      name: p.name,
      category: p.categories?.name,
      brand: p.brands?.name,
      part: p.part_number,
      material: p.materials?.name,
      country: p.countries?.name,
      size: p.size,
      total: sum,
      unit,
      min,
      status: !p.is_active ? "Ngừng kinh doanh" : sum === 0 ? "Hết hàng" : min > 0 && sum <= min ? "Sắp hết" : "Đủ hàng",
    });
    for (const s of stock) {
      detail.addRow({
        sku: p.sku,
        name: p.name,
        code: s.locations.code,
        warehouse: s.locations.racks.zones.warehouses.name,
        zone: s.locations.racks.zones.name,
        rack: s.locations.racks.name,
        qty: Number(s.quantity),
        unit,
      });
    }
  }
  return wb.xlsx.writeBuffer();
}

export async function buildMovementsWorkbook({ rows, reversed }: Awaited<ReturnType<typeof getMovementsExport>>) {
  const wb = new ExcelJS.Workbook();
  const ws = addSheet(wb, "Nhập xuất", [
    { header: "Số", key: "id", width: 8 },
    { header: "Ngày", key: "date", width: 13 },
    { header: "Giờ ghi", key: "at", width: 19 },
    { header: "Thao tác", key: "type", width: 14 },
    { header: "Mã hàng", key: "sku", width: 24 },
    { header: "Tên hàng", key: "name", width: 42 },
    { header: "Số lượng", key: "qty", width: 12, style: QTY },
    { header: "Đơn vị", key: "unit", width: 10 },
    { header: "Từ vị trí", key: "from", width: 16 },
    { header: "Đến vị trí", key: "to", width: 16 },
    { header: "Người làm", key: "user", width: 24 },
    { header: "Số phiếu", key: "doc", width: 18 },
    { header: "Nhà cung cấp", key: "supplier", width: 24 },
    { header: "Hoá đơn", key: "ref", width: 18 },
    { header: "Ghi chú", key: "note", width: 36 },
    { header: "Trạng thái", key: "status", width: 18 },
  ]);
  for (const m of rows) {
    ws.addRow({
      id: m.id,
      date: formatDate(m.movement_date),
      at: formatDateTime(m.created_at),
      type: TYPE_LABEL[m.type] ?? m.type,
      sku: m.product?.sku,
      name: m.product?.name,
      qty: Number(m.quantity),
      unit: m.product?.units?.name,
      from: m.from_loc?.code,
      to: m.to_loc?.code,
      user: m.user?.full_name,
      doc: m.doc?.doc_no,
      supplier: m.doc?.suppliers?.name,
      ref: m.doc?.reference_no,
      note: m.note,
      status: m.reverses_id ? `Huỷ thao tác số ${m.reverses_id}` : reversed.has(m.id) ? "Đã huỷ" : "",
    });
  }
  return wb.xlsx.writeBuffer();
}
