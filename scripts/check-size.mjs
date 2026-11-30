// Kiểm tra dung lượng JavaScript (đã nén gzip) phải tải để mở từng trang.
// Chạy SAU khi build: npm run build:check  rồi  npm run check:size
// Không tính phần tải sau (realtime, chuông, hộp thoại) vì nó không làm chậm lúc mở trang.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const LIMITS_KB = { "/(app)/tim-hang/page": 250 };
const DEFAULT_LIMIT_KB = 290;

const dir = process.argv[2] ?? ".next-check";
const manifest = path.join(dir, "app-build-manifest.json");
if (!fs.existsSync(manifest)) {
  console.error(`Chưa có ${manifest}. Hãy chạy "npm run build:check" trước.`);
  process.exit(1);
}
const { pages } = JSON.parse(fs.readFileSync(manifest, "utf8"));
const size = new Map();
const gz = (f) => {
  if (!size.has(f)) size.set(f, zlib.gzipSync(fs.readFileSync(path.join(dir, f))).length);
  return size.get(f);
};

let failed = false;
for (const page of Object.keys(pages).filter((p) => p.endsWith("/page")).sort()) {
  const group = page.match(/^\/\((app|auth)\)/)?.[0];
  const files = new Set([...pages[page], ...(pages["/layout"] ?? []), ...(group ? (pages[`${group}/layout`] ?? []) : [])]);
  const kb = [...files].filter((f) => f.endsWith(".js")).reduce((sum, f) => sum + gz(f), 0) / 1024;
  const limit = LIMITS_KB[page] ?? DEFAULT_LIMIT_KB;
  const ok = kb <= limit;
  if (!ok) failed = true;
  console.log(`${ok ? "ĐẠT " : "VƯỢT"} ${kb.toFixed(0).padStart(4)} / ${limit} kB  ${page}`);
}
process.exit(failed ? 1 : 0);
