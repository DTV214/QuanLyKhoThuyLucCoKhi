"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { refreshItems } from "@/lib/catalog/store";
import { addProductImages } from "../actions";
import { MAX_IMAGES } from "../constants";
import type { ProductImage } from "../schemas";
import { uploadImages } from "../upload";
import { PhotoButtons } from "./photo-buttons";

/** Thêm ảnh cho một mặt hàng đã có (mọi người dùng được). Tải xong là lưu luôn. */
export function AddPhotos({ productId, remaining = MAX_IMAGES }: { productId: string; remaining?: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function add(files: File[]) {
    if (files.length > remaining) toast.warning(`Chỉ thêm được ${remaining} ảnh nữa (mỗi mặt hàng tối đa ${MAX_IMAGES})`);
    setBusy(true);
    const images: ProductImage[] = [];
    await uploadImages(files.slice(0, remaining), { done: (img) => images.push(img), error: (m) => toast.error(m) });
    if (images.length) {
      try {
        const res = await addProductImages({ productId, images });
        if (res.ok) {
          toast.success(res.message);
          refreshItems([productId]);
          router.refresh();
        } else toast.error(res.error);
      } catch {
        toast.error("Mất kết nối, chưa lưu được ảnh. Vui lòng thử lại.");
      }
    }
    setBusy(false);
  }

  return busy ? (
    <p className="flex min-h-12 items-center gap-2 text-base text-muted-foreground" role="status">
      <Loader2 className="size-5 animate-spin" /> Đang tải ảnh lên…
    </p>
  ) : (
    <PhotoButtons onFiles={(f) => void add(f)} />
  );
}
