/** "Φ8" → "PHI8", "Inox 316L" → "INOX316L" */
export const codePart = (t: string, max = 12) =>
  t
    .replace(/[ΦφØø⌀]\s*/g, "PHI")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .replace(/"/g, "IN")
    .toUpperCase()
    .replace(/[^A-Z0-9./]+/g, "")
    .slice(0, max);

/** Mã gợi ý từ loại hàng + tên, thêm -2, -3… nếu đã có */
export function suggestSku(categoryCode: string | undefined, name: string, exists: (sku: string) => boolean): string {
  const base = ["TD", categoryCode && codePart(categoryCode), codePart(name, 18)].filter(Boolean).join("-").slice(0, 36);
  if (!exists(base)) return base;
  for (let i = 2; i < 100; i++) if (!exists(`${base}-${i}`)) return `${base}-${i}`;
  return base;
}
