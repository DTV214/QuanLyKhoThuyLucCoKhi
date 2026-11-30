// Build thử vào .next-check để không làm hỏng server dev đang chạy. Chạy: npm run build:check
import { spawnSync } from "node:child_process";
import fs from "node:fs";

const keep = ["tsconfig.json", "next-env.d.ts"].filter((f) => fs.existsSync(f)).map((f) => [f, fs.readFileSync(f)]);

const result = spawnSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], {
  stdio: "inherit",
  env: { ...process.env, NEXT_DIST_DIR: ".next-check" },
});

// Next tự sửa các file này theo thư mục build → trả lại như cũ
for (const [file, content] of keep) fs.writeFileSync(file, content);
if (result.status !== 0) process.exit(result.status ?? 1);

const check = spawnSync(process.execPath, ["scripts/check-manifest.mjs"], {
  stdio: "inherit",
  env: { ...process.env, NEXT_DIST_DIR: ".next-check" },
});
process.exit(check.status ?? 1);
