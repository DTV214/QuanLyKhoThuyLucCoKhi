import type { NextConfig } from "next";

/** Phần tối thiểu của webpack mà plugin bên dưới cần (không cài thêm gói webpack chỉ để lấy kiểu) */
type Compiler = {
  hooks: {
    compilation: {
      tap(
        name: string,
        fn: (compilation: {
          modules: Iterable<object>;
          chunkGraph: { getModuleId(m: object): string | number | null; setModuleId(m: object, id: number): void };
          hooks: { afterOptimizeModuleIds: { tap(name: string, fn: () => void): void } };
        }) => void,
      ): void;
    };
  };
};

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" }, // không cho web khác nhúng trang (chống lừa bấm)
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

/**
 * Tránh lỗi của Next.js 15.5: webpack có thể gán mã số 0 cho một component, nhưng Next kiểm tra
 * `if (concatenatedModId)` nên coi 0 là "không có" và bỏ component đó khỏi React Client Manifest
 * → mọi trang dùng nó báo "Could not find the module ... in the React Client Manifest".
 * Mã số phụ thuộc máy build nên lỗi có thể chỉ xảy ra trên Vercel (đã gặp với menu app-nav.tsx).
 * Cách tránh: đổi mã 0 thành một mã chưa ai dùng. `scripts/check-manifest.mjs` kiểm tra lại sau khi build.
 */
class AvoidModuleIdZero {
  apply(compiler: Compiler) {
    compiler.hooks.compilation.tap("AvoidModuleIdZero", (compilation) => {
      compilation.hooks.afterOptimizeModuleIds.tap("AvoidModuleIdZero", () => {
        const graph = compilation.chunkGraph;
        const modules = [...compilation.modules];
        const used = new Set(modules.map((m) => String(graph.getModuleId(m))));
        for (const m of modules) {
          if (graph.getModuleId(m) !== 0) continue;
          let id = 1;
          while (used.has(String(id))) id++;
          used.add(String(id));
          graph.setModuleId(m, id);
        }
      });
    });
  }
}

const nextConfig: NextConfig = {
  // Đang chạy `npm run dev` mà cần build thử: dùng `npm run build:check` (thư mục riêng),
  // vì dev và build dùng chung .next sẽ làm hỏng lẫn nhau.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  webpack(config, { dev }) {
    if (!dev) config.plugins.push(new AvoidModuleIdZero());
    return config;
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
