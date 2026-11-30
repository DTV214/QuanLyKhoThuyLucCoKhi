"use client";

import { Loader2, Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CONNECTION_OPTIONS, MEDIA_OPTIONS } from "@/features/products/constants";
import { FILTER_KEYS, type CatalogOptions, type FilterKey, type Filters } from "@/lib/catalog/types";
import { SCROLL_ROW } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

const SELECTS = [
  { key: "kho", label: "Kho", src: "warehouses" },
  { key: "loai", label: "Loại hàng", src: "categories" },
  { key: "hang", label: "Thương hiệu", src: "brands" },
  { key: "vatlieu", label: "Vật liệu", src: "materials" },
  { key: "xuatxu", label: "Xuất xứ", src: "countries" },
] as const;

/** Ô tìm + bộ lọc. Trang (SearchView) giữ giá trị và ghi lên URL → gửi link được, bấm Back vẫn giữ. */
export function SearchFilters({
  q,
  onQueryChange,
  filters,
  update,
  options,
  canFilterNoImage,
  loading,
}: {
  q: string;
  onQueryChange: (q: string) => void;
  filters: Filters;
  update: (patch: Partial<Record<FilterKey, string | null>>) => void;
  options: CatalogOptions | null;
  canFilterNoImage: boolean;
  loading: boolean;
}) {
  const activeCount = FILTER_KEYS.filter((k) => filters[k] && (k !== "chuaanh" || canFilterNoImage)).length;
  const [open, setOpen] = useState(activeCount > 0);
  const flip = (k: FilterKey, value = "1") => update({ [k]: filters[k] === value ? null : value });

  const select = "h-12 w-full min-w-0 rounded-xl border border-input bg-background px-3 text-base";

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-4 size-6 -translate-y-1/2 text-primary" />
          <Input
            type="search"
            value={q}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="VD: van phi8, hat bap 316"
            aria-label="Tìm hàng"
            className="h-14 rounded-2xl bg-background pr-12 pl-13 text-lg shadow-sm"
          />
          {loading && <Loader2 className="absolute top-1/2 right-4 size-5 -translate-y-1/2 animate-spin text-muted-foreground" />}
        </div>
        <Button
          type="button"
          variant={open || activeCount ? "default" : "outline"}
          size="xl"
          className="h-14"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label="Bộ lọc"
        >
          <SlidersHorizontal />
          <span className="hidden sm:inline">Bộ lọc</span>
          {activeCount > 0 && <span className="rounded-full bg-background/25 px-2 text-sm">{activeCount}</span>}
        </Button>
      </div>

      {/* Lọc nhanh 1 chạm */}
      <div className={SCROLL_ROW}>
        {options?.warehouses.map((w) => (
          <Toggle key={w.id} on={filters.kho === w.id} onClick={() => flip("kho", w.id)}>
            {w.name}
          </Toggle>
        ))}
        <Toggle on={filters.conhang === "1"} onClick={() => flip("conhang")}>Còn hàng</Toggle>
        <Toggle on={filters.saphet === "1"} onClick={() => flip("saphet")}>Sắp hết</Toggle>
        {canFilterNoImage && (
          <Toggle on={filters.chuaanh === "1"} onClick={() => flip("chuaanh")}>Chưa có ảnh</Toggle>
        )}
      </div>

      {open && (
        <div className="space-y-4 rounded-2xl border bg-background p-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-5">
            {SELECTS.map((s) => (
              <div key={s.key} className="space-y-1">
                <Label htmlFor={`f-${s.key}`} className="text-sm">{s.label}</Label>
                <select id={`f-${s.key}`} className={select} value={filters[s.key] ?? ""} onChange={(e) => update({ [s.key]: e.target.value || null })}>
                  <option value="">Tất cả</option>
                  {((options?.[s.src] ?? []) as { id: string; name: string; parentId?: string | null }[]).map((o) => (
                    <option key={o.id} value={o.id}>{o.parentId ? `— ${o.name}` : o.name}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label htmlFor="f-moichat" className="text-sm">Môi chất sử dụng</Label>
              <select id="f-moichat" className={select} value={filters.moichat ?? ""} onChange={(e) => update({ moichat: e.target.value || null })}>
                <option value="">Tất cả</option>
                {MEDIA_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <DebouncedInput id="f-nhietdo" label="Chịu được nhiệt độ (°C)" placeholder="VD: 250" inputMode="decimal"
              value={filters.nhietdo ?? ""} onCommit={(x) => update({ nhietdo: x.replace(",", ".") || null })} />
            <DebouncedInput id="f-daunoi" label="Cỡ đầu nối" placeholder='VD: Φ8, 1/4"' list="dl-daunoi"
              value={filters.daunoi ?? ""} onCommit={(x) => update({ daunoi: x || null })} />
            <datalist id="dl-daunoi">{CONNECTION_OPTIONS.map((c) => <option key={c} value={c} />)}</datalist>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {activeCount > 0 && (
              <Button type="button" variant="ghost" size="lg" className="ml-auto" onClick={() => update(Object.fromEntries(FILTER_KEYS.map((k) => [k, null])))}>
                <X /> Bỏ hết bộ lọc
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={cn("h-11 shrink-0 rounded-full border px-4 text-base whitespace-nowrap", on ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted")}>
      {on && "✓ "}{children}
    </button>
  );
}

function DebouncedInput({ id, label, value, onCommit, ...rest }: {
  id: string;
  label: string;
  value: string;
  onCommit: (v: string) => void;
} & Omit<React.ComponentProps<typeof Input>, "value" | "onChange" | "id">) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="text-sm">{label}</Label>
      <Input id={id} value={v} onChange={(e) => setV(e.target.value)} onBlur={() => v !== value && onCommit(v.trim())}
        onKeyDown={(e) => e.key === "Enter" && onCommit(v.trim())} className="h-12 rounded-xl px-3 text-base" {...rest} />
    </div>
  );
}
