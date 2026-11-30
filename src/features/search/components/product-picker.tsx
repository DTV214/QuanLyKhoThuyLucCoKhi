"use client";

import { Loader2, Plus, Search, X } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCatalogItem, useSearch } from "@/lib/catalog/hooks";
import type { SearchItem } from "@/lib/catalog/types";
import { formatQty } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ProductThumb } from "./product-thumb";

/** Ô chọn mặt hàng: gõ tên / mã → chọn trong danh sách */
export function ProductPicker({
  value,
  onChange,
  invalid,
  autoFocus,
  onCreate,
}: {
  value: SearchItem | null;
  onChange: (p: SearchItem | null) => void;
  invalid?: boolean;
  autoFocus?: boolean;
  /** quản lý: tạo mặt hàng mới với tên đang gõ */
  onCreate?: (name: string) => void;
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const { items: results, loading, approximate, error } = useSearch({ q: q.trim() }, 8, Boolean(q.trim()));
  const fresh = useCatalogItem(value?.id);
  const listId = useId();

  if (value) {
    // ảnh và tồn mới nhất (có thể vừa được thêm ảnh hoặc có người vừa lấy hàng)
    const p = fresh ?? value;
    return (
      <div className="flex items-center gap-3 rounded-xl border-2 border-primary/30 bg-accent/40 p-2 pr-1">
        <ProductThumb url={p.imageUrl} className="size-20 sm:size-24" />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 font-semibold">{p.name}</p>
          <p className="truncate text-sm text-muted-foreground">
            <span className="font-mono">{p.sku}</span> · đang có {formatQty(p.totalQuantity)} {p.unitName.toLowerCase()}
          </p>
        </div>
        <Button type="button" variant="ghost" size="icon-lg" className="size-11 shrink-0" aria-label="Đổi mặt hàng" onClick={() => onChange(null)}>
          <X />
        </Button>
      </div>
    );
  }

  const choose = (p: SearchItem) => {
    onChange(p);
    setQ("");
    setOpen(false);
  };

  return (
    <div className="relative">
      <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={q}
        autoFocus={autoFocus}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, results.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === "Enter" && results[active]) {
            e.preventDefault();
            choose(results[active]);
          }
        }}
        role="combobox"
        aria-expanded={open && results.length > 0}
        aria-controls={listId}
        aria-invalid={invalid}
        placeholder="Gõ tên hoặc mã hàng, vd: van phi8"
        className="h-14 rounded-xl pr-10 pl-12 text-base"
      />
      {loading && <Loader2 className="absolute top-1/2 right-4 size-5 -translate-y-1/2 animate-spin text-muted-foreground" />}
      {open && q.trim() && !loading && (
        <ul id={listId} role="listbox" className="absolute inset-x-0 top-full z-30 mt-1 max-h-80 overflow-y-auto rounded-xl border bg-popover p-1 shadow-lg">
          {results.length === 0 && <li className="p-4 text-center text-muted-foreground">{error ?? "Không tìm thấy mặt hàng"}</li>}
          {results.length === 0 && !error && onCreate && (
            <li>
              <Button type="button" size="lg" className="h-12 w-full text-base whitespace-normal" onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setOpen(false);
                  onCreate(q.trim());
                }}>
                <Plus /> Tạo mặt hàng mới
              </Button>
            </li>
          )}
          {approximate && <li className="px-3 py-2 text-sm font-medium text-amber-700">Không có kết quả đúng hẳn. Có phải bạn tìm:</li>}
          {results.map((p, i) => (
            <li key={p.id} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(p)}
                className={cn("flex w-full items-center gap-3 rounded-lg p-2 text-left", i === active ? "bg-accent" : "hover:bg-muted")}
              >
                <ProductThumb url={p.imageUrl} className="size-14" />
                <span className="min-w-0">
                  <span className="line-clamp-1 font-medium">{p.name}</span>
                  <span className="block truncate text-sm text-muted-foreground">
                    <span className="font-mono">{p.sku}</span> · có {formatQty(p.totalQuantity)} {p.unitName.toLowerCase()}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
