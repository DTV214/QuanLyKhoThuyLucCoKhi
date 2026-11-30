const TZ = "Asia/Ho_Chi_Minh";

/** Ngày hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD (mặc định cho ngày nhập/xuất) */
export function todayISO(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
}

/** Ngày theo giờ Việt Nam (YYYY-MM-DD). Không cắt chuỗi ISO vì chuỗi đó là giờ UTC. */
export function toVnDate(value: string | Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(typeof value === "string" ? new Date(value) : value);
}

/** 26/11/2026 */
export function formatDate(value: string | Date): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("vi-VN", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
}

/** 26/11/2026 14:05 */
export function formatDateTime(value: string | Date): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: TZ,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

/** Cộng / trừ số ngày: shiftDate("2026-11-30", -1) → "2026-11-29" */
export function shiftDate(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** "vừa xong", "5 phút trước", "3 giờ trước"; quá 7 ngày thì hiện ngày giờ */
export function timeAgo(value: string, now = Date.now()): string {
  const minutes = Math.floor((now - new Date(value).getTime()) / 60_000);
  if (minutes < 1) return "vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} giờ trước`;
  if (minutes < 7 * 24 * 60) return `${Math.floor(minutes / (24 * 60))} ngày trước`;
  return formatDateTime(value);
}
