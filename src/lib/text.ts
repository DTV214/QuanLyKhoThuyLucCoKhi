/**
 * Chuẩn hoá chữ để tìm kiếm, giống hàm f_norm trong database:
 * bỏ dấu, chữ thường, "Φ 8" / "Ø8" → "phi8".
 */
export function normText(s: string): string {
  return s
    .replace(/[ΦφØø⌀]\s*/g, "phi")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .trim();
}
