import { z } from "zod";
import { MAX_IMAGES } from "./constants";

const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Tối đa ${max} ký tự`)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

const optId = z
  .string()
  .optional()
  .nullable()
  .transform((v) => (v ? v : null))
  .pipe(z.uuid().nullable());

/** Ô số không bắt buộc: "" → null, "2,5" → 2.5 */
const optNum = (opts: { min?: number; max?: number; positive?: boolean; label: string }) =>
  z
    .union([z.number(), z.string(), z.null()])
    .default(null) // Zod 4 báo lỗi nếu form không gửi ô này (form tạo nhanh) → coi như bỏ trống
    .transform((v, ctx) => {
      if (v === null || (typeof v === "string" && v.trim() === "")) return null;
      const n = typeof v === "number" ? v : Number(v.replace(",", "."));
      if (!Number.isFinite(n)) {
        ctx.addIssue({ code: "custom", message: `${opts.label} phải là số` });
        return z.NEVER;
      }
      if (opts.positive && n <= 0) {
        ctx.addIssue({ code: "custom", message: `${opts.label} phải lớn hơn 0` });
        return z.NEVER;
      }
      if (opts.min !== undefined && n < opts.min) {
        ctx.addIssue({ code: "custom", message: `${opts.label} không nhỏ hơn ${opts.min}` });
        return z.NEVER;
      }
      if (opts.max !== undefined && n > opts.max) {
        ctx.addIssue({ code: "custom", message: `${opts.label} không lớn hơn ${opts.max}` });
        return z.NEVER;
      }
      return n;
    });

export const productImageSchema = z.object({
  url: z.url().refine((u) => u.startsWith("https://res.cloudinary.com/"), "Ảnh phải tải lên qua hệ thống"),
  publicId: z.string().min(1).max(300),
});
export type ProductImage = z.infer<typeof productImageSchema>;

/** Thông số khác: tên – giá trị tự do (cho hàng có thông số lạ) */
export const extraSpecSchema = z.object({
  label: z.string().trim().min(1, "Thiếu tên thông số").max(60, "Tên thông số tối đa 60 ký tự"),
  value: z.string().trim().min(1, "Thiếu giá trị").max(200, "Giá trị tối đa 200 ký tự"),
});
export type ExtraSpec = z.infer<typeof extraSpecSchema>;

export const productSchema = z
  .object({
    id: optId,
    sku: z
      .string()
      .trim()
      .min(2, "Mã mặt hàng tối thiểu 2 ký tự")
      .max(40, "Mã mặt hàng tối đa 40 ký tự")
      .regex(/^[A-Za-z0-9./_-]+$/, "Mã chỉ gồm chữ không dấu, số và các ký tự . / _ -"),
    partNumber: optText(60),
    name: z.string().trim().min(2, "Tên hàng tối thiểu 2 ký tự").max(200, "Tên hàng tối đa 200 ký tự"),
    originalName: optText(200),
    categoryId: z.uuid({ error: "Vui lòng chọn loại hàng" }),
    brandId: optId,
    countryId: optId,
    materialId: optId,
    unitId: z.uuid({ error: "Vui lòng chọn đơn vị tính" }),
    size: optText(40),
    qualityStandard: optText(100),
    connectionA: optText(40),
    connectionB: optText(40),
    tempMin: optNum({ label: "Nhiệt độ thấp nhất", min: -273, max: 2000 }),
    tempMax: optNum({ label: "Nhiệt độ cao nhất", min: -273, max: 2000 }),
    pressureMax: optNum({ label: "Áp suất", positive: true, max: 100000 }),
    media: z.array(z.string().trim().min(1).max(40)).max(20, "Tối đa 20 môi chất").default([]),
    lengthMm: optNum({ label: "Chiều dài", positive: true, max: 100000 }),
    widthMm: optNum({ label: "Chiều rộng", positive: true, max: 100000 }),
    heightMm: optNum({ label: "Chiều cao", positive: true, max: 100000 }),
    weightG: optNum({ label: "Khối lượng", positive: true, max: 10000000 }),
    minStock: optNum({ label: "Tồn tối thiểu", min: 0, max: 10000000 }).transform((v) => v ?? 0),
    specs: z.record(z.string(), z.union([z.string(), z.number()])).default({}),
    extraSpecs: z
      .array(z.object({ label: z.string(), value: z.string() }))
      .max(30, "Tối đa 30 thông số khác")
      .default([])
      // bỏ dòng trống hoàn toàn trước khi kiểm tra
      .transform((rows) => rows.filter((r) => r.label.trim() || r.value.trim()))
      .pipe(z.array(extraSpecSchema)),
    images: z.array(productImageSchema).max(MAX_IMAGES, `Tối đa ${MAX_IMAGES} ảnh`).default([]),
    /** Các ảnh form đã thấy khi mở. Ảnh không có ở đây là do người khác vừa thêm → phải giữ lại */
    openedImageIds: z.array(z.string().max(300)).max(50).default([]),
    description: optText(4000),
    note: optText(1000),
  })
  .refine((v) => v.tempMin === null || v.tempMax === null || v.tempMin <= v.tempMax, {
    path: ["tempMax"],
    message: "Nhiệt độ cao nhất phải lớn hơn hoặc bằng nhiệt độ thấp nhất",
  });

export type ProductInput = z.input<typeof productSchema>;
export type ProductValues = z.output<typeof productSchema>;

export const addImagesSchema = z.object({
  productId: z.uuid(),
  images: z.array(productImageSchema).min(1).max(MAX_IMAGES),
});

export const setProductActiveSchema = z.object({ id: z.uuid(), active: z.boolean() });
