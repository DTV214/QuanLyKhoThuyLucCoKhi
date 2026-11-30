"use client";

import { Search } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const loadDialog = () => import("./quick-search-dialog").then((m) => m.QuickSearchDialog);
const QuickSearchDialog = dynamic(loadDialog, { ssr: false });

/** Tìm nhanh từ bất kỳ trang nào: nút trên thanh đầu trang hoặc phím Ctrl+K (⌘K trên Mac). */
export function QuickSearch() {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setLoaded(true);
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <Button
        variant="outline"
        size="lg"
        onPointerEnter={() => void loadDialog()}
        onClick={() => {
          setLoaded(true);
          setOpen(true);
        }}
        className="h-11 justify-start gap-2 text-muted-foreground max-lg:size-11 max-lg:justify-center lg:w-64"
        aria-label="Tìm nhanh mặt hàng"
      >
        <Search className="size-5 text-primary" />
        <span className="max-lg:sr-only">Tìm nhanh…</span>
        <kbd className="ml-auto hidden rounded border bg-muted px-1.5 text-xs lg:inline">Ctrl K</kbd>
      </Button>
      {loaded && <QuickSearchDialog open={open} onOpenChange={setOpen} />}
    </>
  );
}
