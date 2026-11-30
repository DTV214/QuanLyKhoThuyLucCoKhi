import { z } from "zod";

export const RANGES = [7, 30, 90] as const;

/** Số ngày xem trên trang Báo cáo (?ngay=30) */
export const reportFiltersSchema = z.object({
  ngay: z.coerce
    .number()
    .refine((n) => (RANGES as readonly number[]).includes(n))
    .catch(30),
});

const day = z.string().refine((v) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
}, "Ngày không hợp lệ");

/** Khoảng ngày khi xuất Excel nhập / xuất */
export const exportRangeSchema = z
  .object({ tu: day, den: day })
  .refine((v) => v.tu <= v.den, "“Từ ngày” phải trước hoặc bằng “Đến ngày”");
