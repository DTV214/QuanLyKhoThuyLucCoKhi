"use client";

import { Camera, ImagePlus } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";

/** Hai nút "Chụp ảnh" (chỉ máy cảm ứng: điện thoại, máy tính bảng) và "Chọn ảnh" */
export function PhotoButtons({ onFiles, disabled }: { onFiles: (files: File[]) => void; disabled?: boolean }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const handle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = ""; // cho phép chọn lại đúng ảnh đó
    if (files.length) onFiles(files);
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="lg" className="hidden h-12 flex-1 px-4 text-base pointer-coarse:inline-flex sm:flex-none" onClick={() => cameraRef.current?.click()} disabled={disabled}>
        <Camera /> Chụp ảnh
      </Button>
      <Button type="button" variant="outline" size="lg" className="h-12 flex-1 px-4 text-base sm:flex-none" onClick={() => fileRef.current?.click()} disabled={disabled}>
        <ImagePlus /> Chọn ảnh
      </Button>
      <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={handle} aria-label="Chọn ảnh từ máy" />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={handle} aria-label="Chụp ảnh" />
    </div>
  );
}
