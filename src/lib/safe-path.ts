/**
 * Chỉ cho chuyển hướng trong chính trang web (chống open redirect).
 * Dựng URL thật rồi so origin: chặn cả "//web-khac", "/\web-khac" và ký tự ẩn.
 */
export function safePath(next: string | null | undefined, fallback = "/tim-hang"): string {
  if (!next?.startsWith("/")) return fallback;
  try {
    const base = "http://noi-bo.invalid";
    const url = new URL(next, base);
    const path = `${url.pathname}${url.search}`;
    // "/.//web-khac" giữ đúng origin nhưng rút gọn thành "//web-khac" → phải kiểm tra lại kết quả
    return url.origin === base && !path.startsWith("//") ? path : fallback;
  } catch {
    return fallback;
  }
}
