"use client";

import { MapPin } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { useSearch } from "@/lib/catalog/hooks";
import { formatQty } from "@/lib/format";
import { ProductThumb } from "./product-thumb";

/** Hộp tìm nhanh (chỉ tải khi bấm nút hoặc Ctrl+K lần đầu). Enter → mở mặt hàng. */
export function QuickSearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const { items: results, loading, approximate, error } = useSearch({ q: q.trim() }, 8, open && Boolean(q.trim()));

  const go = (href: string) => {
    onOpenChange(false);
    setQ("");
    router.push(href);
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title="Tìm nhanh mặt hàng" description="Gõ tên, mã, cỡ hoặc mã kệ" className="max-sm:top-4 sm:max-w-xl">
      <Command shouldFilter={false}>
      <CommandInput value={q} onValueChange={setQ} placeholder="Gõ tên, mã, cỡ… vd: van phi8" className="h-14 text-base" />
      <CommandList className="max-h-[60dvh]">
        {q.trim() && !loading && results.length === 0 && <CommandEmpty className="py-8 text-center text-base">{error ?? "Không tìm thấy mặt hàng."}</CommandEmpty>}
        {!q.trim() && <p className="p-6 text-center text-base text-muted-foreground">Gõ để tìm. Phím tắt: Ctrl + K</p>}
        {results.length > 0 && (
          <CommandGroup heading={approximate ? "Không có kết quả đúng hẳn. Có phải bạn tìm:" : "Mặt hàng"}>
            {results.map((p) => (
              <CommandItem key={p.id} value={p.id} onSelect={() => go(`/mat-hang/${p.id}`)} className="gap-3 py-2">
                <ProductThumb url={p.imageUrl} className="size-16" />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-1 text-base font-medium">{p.name}</span>
                  <span className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
                    <span className="font-mono">{p.sku}</span>
                    <span>Còn {formatQty(p.totalQuantity)} {p.unitName.toLowerCase()}</span>
                    {p.locations[0] && (
                      <span className="flex items-center gap-1 font-mono">
                        <MapPin className="size-3" /> {p.locations[0].code}
                      </span>
                    )}
                  </span>
                </span>
              </CommandItem>
            ))}
            <CommandItem value="__all" onSelect={() => go(`/tim-hang?q=${encodeURIComponent(q.trim())}`)} className="justify-center py-3 text-base font-medium text-primary">
              Xem tất cả kết quả cho “{q.trim()}”
            </CommandItem>
          </CommandGroup>
        )}
      </CommandList>
      </Command>
    </CommandDialog>
  );
}
