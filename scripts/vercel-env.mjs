// Tạo file .env.vercel chỉ gồm các biến web cần, lấy từ .env.local, để Import vào Vercel.
// Chạy: npm run vercel:env -- https://ten-du-an.vercel.app
// KHÔNG in giá trị nào ra màn hình. File nằm trong .gitignore (.env*). Import xong hãy XOÁ file.
import fs from "node:fs";
import { parseEnv } from "node:util";

const OUT = ".env.vercel";
const site = (process.argv[2] ?? "").replace(/\/+$/, "");
if (!/^https:\/\/[a-z0-9.-]+$/i.test(site)) {
  console.error("Cách dùng: npm run vercel:env -- https://ten-du-an.vercel.app");
  process.exit(1);
}

const env = { ...parseEnv(fs.readFileSync(".env.local", "utf8")), NEXT_PUBLIC_SITE_URL: site };
const names = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "CLOUDINARY_FOLDER",
  "NEXT_PUBLIC_SITE_URL",
];
const missing = names.filter((n) => !env[n]?.trim() || /[\r\n]/.test(env[n]));
if (missing.length) {
  console.error("Thiếu hoặc sai trong .env.local:", missing.join(", "));
  process.exit(1);
}
// Khoá bí mật mà đặt nhầm vào biến công khai thì ai mở web cũng đọc được
if (env.NEXT_PUBLIC_SUPABASE_ANON_KEY.startsWith("sb_secret_") || env.NEXT_PUBLIC_SUPABASE_ANON_KEY === env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error("DỪNG: NEXT_PUBLIC_SUPABASE_ANON_KEY đang chứa khoá bí mật. Hãy điền publishable key.");
  process.exit(1);
}

fs.writeFileSync(OUT, names.map((n) => `${n}=${env[n].trim()}`).join("\n") + "\n");
console.log(`Đã tạo ${OUT} gồm ${names.length} biến:\n- ${names.join("\n- ")}\nImport vào Vercel xong hãy xoá file này.`);
