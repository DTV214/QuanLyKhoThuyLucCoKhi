"use client";

import { useState } from "react";
import { formatQty } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { DailyRow } from "../queries";

// Cặp màu đã kiểm tra cho người mù màu (dataviz validate_palette)
const SERIES = [
  { key: "outCount", label: "Lượt lấy hàng", color: "#1E5AA8" },
  { key: "inCount", label: "Dòng nhập hàng", color: "#059669" },
] as const;

/** Làm tròn đỉnh trục lên số chẵn dễ đọc: 2, 4, 10, 20, 40, 100… */
function niceMax(n: number) {
  if (n <= 2) return 2;
  const p = 10 ** Math.floor(Math.log10(n));
  return [1, 2, 4, 10].map((k) => k * p).find((v) => v >= n) ?? 10 * p;
}

/** "2026-11-30" → "30/11" (cắt chuỗi, không đổi múi giờ) */
const dayMonth = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const fullDay = (iso: string) => `${dayMonth(iso)}/${iso.slice(0, 4)}`;

/**
 * Hai biểu đồ cột cùng thang đo, cùng trục ngày.
 * Rê chuột / chạm / phím ← → để xem số của một ngày; có bảng số bên dưới.
 */
export function ActivityChart({ data }: { data: DailyRow[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(...data.map((d) => Math.max(d.inCount, d.outCount)), 0));
  const current = active === null ? null : data[active];
  const last = data.length - 1;

  function pick(e: React.PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const i = Math.floor(((e.clientX - box.left) / box.width) * data.length);
    setActive(Math.max(0, Math.min(last, i)));
  }

  function onKey(e: React.KeyboardEvent) {
    const move: Record<string, (i: number) => number> = {
      ArrowLeft: (i) => Math.max(0, i - 1),
      ArrowRight: (i) => Math.min(last, i + 1),
      Home: () => 0,
      End: () => last,
    };
    if (!move[e.key]) return;
    e.preventDefault();
    setActive((i) => move[e.key](i ?? last));
  }

  return (
    <div className="space-y-5">
      {/* Dòng số liệu cố định chỗ: không che cột, đọc được trên điện thoại */}
      <p className="min-h-12 rounded-xl bg-muted px-4 py-3 text-base" aria-live="polite">
        {current ? (
          <>
            <span className="text-muted-foreground">Ngày {fullDay(current.day)}: </span>
            lấy <b>{formatQty(current.outCount)}</b> lượt, nhập <b>{formatQty(current.inCount)}</b> dòng
          </>
        ) : (
          <span className="text-muted-foreground">Chạm hoặc rê chuột vào cột để xem số của từng ngày.</span>
        )}
      </p>

      {SERIES.map((s) => (
        <figure key={s.key} className="space-y-2">
          <figcaption className="flex items-center gap-2 text-base font-medium">
            <span aria-hidden className="size-3 rounded-sm" style={{ backgroundColor: s.color }} />
            {s.label}
          </figcaption>
          <div className="grid grid-cols-[2.5rem_1fr] gap-x-2">
            <div className="relative h-36 text-right text-sm text-muted-foreground" aria-hidden>
              <span className="absolute top-0 right-0 -translate-y-1/2">{formatQty(max)}</span>
              <span className="absolute top-1/2 right-0 -translate-y-1/2">{formatQty(max / 2)}</span>
              <span className="absolute right-0 bottom-0 translate-y-1/2">0</span>
            </div>
            <div
              role="group"
              tabIndex={0}
              aria-label={`${s.label} theo ngày, từ ${fullDay(data[0].day)} đến ${fullDay(data[last].day)}. Dùng phím mũi tên để xem từng ngày.`}
              onPointerDown={pick}
              onPointerMove={pick}
              onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
              onKeyDown={onKey}
              className="relative flex h-36 touch-pan-y items-end rounded outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span aria-hidden className="absolute inset-x-0 top-0 border-t border-border" />
              <span aria-hidden className="absolute inset-x-0 top-1/2 border-t border-border" />
              <span aria-hidden className="absolute inset-x-0 bottom-0 border-t border-border" />
              {data.map((d, i) => (
                <span key={d.day} aria-hidden className={cn("relative flex h-full min-w-0 flex-1 items-end justify-center px-px", i === active && "bg-accent")}>
                  <span
                    className="w-full max-w-6 rounded-t"
                    style={{
                      height: `${(d[s.key] / max) * 100}%`,
                      backgroundColor: s.color,
                      opacity: active === null || active === i ? 1 : 0.55,
                    }}
                  />
                </span>
              ))}
            </div>
            <div className="col-start-2 flex justify-between pt-1.5 text-sm text-muted-foreground" aria-hidden>
              <span>{dayMonth(data[0].day)}</span>
              <span>{dayMonth(data[Math.floor(last / 2)].day)}</span>
              <span>{dayMonth(data[last].day)}</span>
            </div>
          </div>
        </figure>
      ))}

      <details className="rounded-xl border">
        <summary className="flex min-h-11 cursor-pointer items-center px-4 text-base font-medium">Xem dạng bảng số</summary>
        <div className="max-h-80 overflow-y-auto border-t">
          <table className="w-full text-base">
            <thead className="sticky top-0 bg-muted text-left">
              <tr>
                <th className="px-4 py-2 font-medium">Ngày</th>
                <th className="px-4 py-2 text-right font-medium">Lấy</th>
                <th className="px-4 py-2 text-right font-medium">Nhập</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {[...data].reverse().map((d) => (
                <tr key={d.day} className="border-t">
                  <td className="px-4 py-2">{fullDay(d.day)}</td>
                  <td className="px-4 py-2 text-right">{formatQty(d.outCount)}</td>
                  <td className="px-4 py-2 text-right">{formatQty(d.inCount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
