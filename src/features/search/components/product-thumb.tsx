import { Package } from "lucide-react";
import { cldUrl } from "@/lib/cloudinary-url";
import { cn } from "@/lib/utils";

/** Ảnh nhỏ của mặt hàng; chưa có ảnh thì hiện hình hộp */
export function ProductThumb({ url, name = "", className }: { url: string | null; name?: string; className?: string }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={cldUrl(url, 320)!} alt={name} className={cn("size-12 shrink-0 rounded-lg border bg-white object-contain", className)} />
  ) : (
    <span className={cn("flex size-12 shrink-0 flex-col items-center justify-center rounded-lg border bg-muted text-muted-foreground", className)}>
      <Package className="size-6" />
      {name && <span className="text-xs">Chưa có ảnh</span>}
    </span>
  );
}
