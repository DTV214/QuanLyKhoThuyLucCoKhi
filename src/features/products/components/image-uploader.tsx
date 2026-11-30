"use client";

import { ArrowLeft, ArrowRight, Loader2, Star, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cldUrl } from "@/lib/cloudinary-url";
import { cn } from "@/lib/utils";
import { MAX_IMAGES } from "../constants";
import type { ProductImage } from "../schemas";
import { uploadImages } from "../upload";
import { PhotoButtons } from "./photo-buttons";

/** Tải nhiều ảnh, ảnh đầu tiên là ảnh chính; đổi thứ tự, xoá */
export function ImageUploader({
  value,
  onChange,
  onUploaded,
  onBusyChange,
}: {
  value: ProductImage[];
  onChange: (v: ProductImage[]) => void;
  /** báo lên để biết ảnh nào mới tải (dọn dẹp khi huỷ) */
  onUploaded?: (publicId: string) => void;
  /** đang tải ảnh → form chưa cho lưu */
  onBusyChange?: (busy: boolean) => void;
}) {
  const [uploading, setUploading] = useState(0);
  const remaining = MAX_IMAGES - value.length;
  // Ảnh mới nhất: người dùng có thể xoá / đổi thứ tự ảnh cũ trong lúc ảnh mới đang tải
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);

  async function handleFiles(files: File[]) {
    if (files.length > remaining) toast.warning(`Chỉ thêm được ${remaining} ảnh nữa (tối đa ${MAX_IMAGES})`);
    const list = files.slice(0, remaining);
    setUploading(list.length);
    onBusyChange?.(true);
    await uploadImages(list, {
      done: (img) => {
        latest.current = [...latest.current, img];
        onChange(latest.current);
        onUploaded?.(img.publicId);
      },
      error: (m) => toast.error(m),
      settled: () => setUploading((n) => n - 1),
    });
    onBusyChange?.(false);
  }

  const move = (i: number, dir: -1 | 1) => {
    const next = [...value];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {value.map((img, i) => (
          <figure key={img.publicId} className={cn("min-w-0 overflow-hidden rounded-xl border bg-muted", i === 0 && "ring-3 ring-primary")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cldUrl(img.url, 400)!} alt={`Ảnh ${i + 1}`} className="aspect-square w-full object-contain" />
            <figcaption className="flex flex-wrap items-center justify-between gap-1 border-t bg-background p-1">
              {i === 0 ? (
                <span className="flex items-center gap-1 px-1 text-sm font-semibold text-primary">
                  <Star className="size-4 fill-current" /> Ảnh chính
                </span>
              ) : (
                <Button type="button" variant="ghost" size="sm" onClick={() => onChange([img, ...value.filter((_, j) => j !== i)])}>
                  <Star /> Đặt chính
                </Button>
              )}
              <span className="flex">
                <Button type="button" variant="ghost" size="icon-lg" aria-label="Lên trước" disabled={i === 0} onClick={() => move(i, -1)}>
                  <ArrowLeft />
                </Button>
                <Button type="button" variant="ghost" size="icon-lg" aria-label="Ra sau" disabled={i === value.length - 1} onClick={() => move(i, 1)}>
                  <ArrowRight />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-lg"
                  aria-label="Bỏ ảnh"
                  className="text-destructive"
                  onClick={() => onChange(value.filter((_, j) => j !== i))}
                >
                  <Trash2 />
                </Button>
              </span>
            </figcaption>
          </figure>
        ))}
        {Array.from({ length: uploading }).map((_, i) => (
          <div key={`u${i}`} className="flex aspect-square items-center justify-center rounded-xl border border-dashed text-muted-foreground">
            <Loader2 className="size-8 animate-spin" />
          </div>
        ))}
      </div>

      {remaining > 0 && (
        <PhotoButtons onFiles={(f) => void handleFiles(f)} disabled={uploading > 0} />
      )}
      <p className="text-sm text-muted-foreground">
        Tối đa {MAX_IMAGES} ảnh. Ảnh có viền xanh là ảnh chính hiện ở danh sách. Ảnh lớn sẽ tự thu nhỏ trước khi tải.
      </p>
    </div>
  );
}
