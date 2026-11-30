// Chạy tự động sau `next build`. Kiểm tra mọi component "use client" mà trang cần
// đều có trong React Client Manifest. Thiếu → trang lỗi 500 khi mở, nên dừng build tại đây
// (Vercel sẽ giữ bản cũ đang chạy). Lý do: xem AvoidModuleIdZero trong next.config.ts.
import fs from "node:fs";
import path from "node:path";

const dist = process.env.NEXT_DIST_DIR || ".next";
const APP = path.join("src", "app");

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(path.join(dir, f.name)) : [path.join(dir, f.name)]));

function resolve(from, spec) {
  const base = spec.startsWith("@/") ? path.join("src", spec.slice(2)) : spec.startsWith(".") ? path.join(path.dirname(from), spec) : null;
  if (!base) return null; // thư viện ngoài
  return [base, `${base}.tsx`, `${base}.ts`, path.join(base, "index.ts"), path.join(base, "index.tsx")].find(
    (f) => /\.tsx?$/.test(f) && fs.existsSync(f),
  );
}

/** Đi theo import từ phía máy chủ, dừng ở file "use client" (cần có trong manifest) hoặc "use server" */
function collect(file, seen, clients) {
  if (seen.has(file)) return;
  seen.add(file);
  const code = fs.readFileSync(file, "utf8");
  if (/^\s*["']use client["']/.test(code)) return void clients.add(file);
  if (/^\s*["']use server["']/.test(code)) return;
  for (const m of code.matchAll(/^(?:import|export)\s+(?!type\b)(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']/gm)) {
    const next = resolve(file, m[1]);
    if (next) collect(next, seen, clients);
  }
}

const pages = walk(APP).filter((f) => path.basename(f) === "page.tsx");
let checked = 0;
let missing = 0;
for (const page of pages) {
  const clients = new Set();
  const seen = new Set();
  collect(page, seen, clients);
  // layout, loading, error của mọi thư mục cha
  for (let dir = path.dirname(page); dir.startsWith(APP); dir = path.dirname(dir)) {
    for (const name of ["layout.tsx", "loading.tsx", "error.tsx"]) {
      const f = path.join(dir, name);
      if (fs.existsSync(f)) collect(f, seen, clients);
    }
  }

  const manifestFile = path.join(dist, "server", "app", path.relative(APP, page).replace(/page\.tsx$/, "page_client-reference-manifest.js"));
  const text = fs.readFileSync(manifestFile, "utf8");
  const manifest = JSON.parse(text.slice(text.indexOf("]=", text.indexOf("__RSC_MANIFEST[")) + 2));
  for (const file of clients) {
    checked++;
    if (!manifest.clientModules[path.resolve(file)]) {
      missing++;
      console.error(`THIẾU ${file} trong manifest của ${page}`);
    }
  }
}

if (missing || checked === 0) {
  console.error(missing ? `DỪNG: thiếu ${missing} mục, trang sẽ lỗi khi mở.` : "DỪNG: không kiểm tra được mục nào.");
  process.exit(1);
}
console.log(`Manifest đủ: ${checked} mục trên ${pages.length} trang.`);
