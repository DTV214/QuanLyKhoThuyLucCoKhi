"use client";

import { Save } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { FormField } from "@/components/common/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useCatalog } from "@/lib/catalog/hooks";
import { refreshItems } from "@/lib/catalog/store";
import type { CatalogOptions, SearchItem } from "@/lib/catalog/types";
import { DIALOG_MOBILE_FULL, STICKY_ACTIONS } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import { discardUploadedImages, saveProduct } from "../actions";
import type { ProductImage } from "../schemas";
import { suggestSku } from "../sku";
import { ImageUploader } from "./image-uploader";

/**
 * Tạo nhanh mặt hàng mới ngay trong phiếu nhập (ông chủ / quản trị), không mất phiếu đang làm.
 * Chỉ hỏi ảnh + thông tin bắt buộc; thông số khác bổ sung sau ở "Sửa mặt hàng".
 */
export function QuickCreateDialog({
  initialName,
  options,
  onClose,
  onCreated,
}: {
  initialName: string;
  options: CatalogOptions;
  onClose: () => void;
  onCreated: (item: SearchItem) => void;
}) {
  const { index } = useCatalog();
  const [images, setImages] = useState<ProductImage[]>([]);
  const [uploaded, setUploaded] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [name, setName] = useState(initialName);
  const [categoryId, setCategoryId] = useState("");
  const [unitId, setUnitId] = useState(options.units.find((u) => u.code === "cai")?.id ?? "");
  const [materialId, setMaterialId] = useState("");
  const [customSku, setCustomSku] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const category = options.categories.find((c) => c.id === categoryId);
  const exists = (sku: string) => Boolean(index?.entries.some((e) => e.item.sku.toUpperCase() === sku.toUpperCase()));
  const sku = customSku ?? (name.trim() ? suggestSku(category?.code, name, exists) : "");
  const busy = pending || uploading;

  function discard(keep: ProductImage[]) {
    const unused = uploaded.filter((id) => !keep.some((i) => i.publicId === id));
    if (unused.length) void discardUploadedImages(unused).catch(() => {});
  }

  function close() {
    if (busy) return;
    discard([]);
    onClose();
  }

  function save() {
    setError(null);
    setErrors({});
    startTransition(async () => {
      try {
        const res = await saveProduct({ sku, name, categoryId, unitId, materialId, images, openedImageIds: [] });
        if (!res.ok) {
          setError(res.error);
          setErrors(Object.fromEntries(Object.entries(res.fieldErrors ?? {}).map(([k, m]) => [k, m[0]])));
          return;
        }
        discard(images);
        refreshItems([res.data.id]);
        const unit = options.units.find((u) => u.id === unitId);
        toast.success(res.message);
        onCreated({
          id: res.data.id,
          sku,
          name: name.trim(),
          imageUrl: images[0]?.url ?? null,
          unitName: unit?.name ?? "",
          allowDecimal: unit?.allowDecimal ?? false,
          totalQuantity: 0,
          locations: [],
          minStock: 0,
          categoryName: category?.name ?? "",
          brandName: null,
          materialName: options.materials.find((m) => m.id === materialId)?.name ?? null,
          countryName: null,
          connectionA: null,
          connectionB: null,
          tempMin: null,
          tempMax: null,
        });
      } catch {
        setError("Mất kết nối. Hãy tìm lại tên hàng xem đã tạo được chưa trước khi bấm Lưu lần nữa.");
      }
    });
  }

  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent className={cn("max-h-[92dvh] overflow-y-auto p-6 text-base sm:max-w-xl", DIALOG_MOBILE_FULL)}>
        <DialogHeader>
          <DialogTitle className="text-2xl">Tạo mặt hàng mới</DialogTitle>
          <DialogDescription className="text-base">Phiếu nhập đang làm vẫn giữ nguyên. Thông số khác có thể bổ sung sau.</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {error && (
            <Alert variant="destructive">
              <AlertDescription className="text-base">{error}</AlertDescription>
            </Alert>
          )}
          <div className="space-y-2">
            <p className="text-base font-medium">Ảnh mặt hàng</p>
            <ImageUploader value={images} onChange={setImages} onUploaded={(id) => setUploaded((p) => [...p, id])} onBusyChange={setUploading} />
          </div>
          <FormField label="Tên hàng" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} placeholder="VD: Hạt bắp inox 316 1/4&quot;" />
          <Select label="Loại hàng" value={categoryId} onChange={setCategoryId} error={errors.categoryId} empty="— Chọn —"
            options={options.categories.map((c) => ({ id: c.id, name: c.parentId ? `— ${c.name}` : c.name }))} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Select label="Đơn vị tính" value={unitId} onChange={setUnitId} error={errors.unitId} empty="— Chọn —" options={options.units} />
            <Select label="Vật liệu (không bắt buộc)" value={materialId} onChange={setMaterialId} error={errors.materialId} empty="— Không chọn —" options={options.materials} />
          </div>
          <FormField label="Mã mặt hàng (tự gợi ý, sửa được)" value={sku} onChange={(e) => setCustomSku(e.target.value)} error={errors.sku}
            hint="Chữ không dấu, số, dấu - . / _" />
          <div className={STICKY_ACTIONS}>
            <Button type="button" size="xl" className="w-full" onClick={save} disabled={busy}>
              <Save /> {uploading ? "Đang tải ảnh…" : pending ? "Đang lưu…" : "Lưu và chọn mặt hàng này"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Select({ label, value, onChange, options, empty, error }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { id: string; name: string }[];
  empty: string;
  error?: string;
}) {
  return (
    <div className="space-y-2">
      <Label className="block space-y-2 text-base font-medium">
        <span>{label}</span>
        <select value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={Boolean(error)}
          className="h-12 w-full rounded-xl border border-input bg-background px-4 text-base font-normal outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive">
          <option value="">{empty}</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
      </Label>
      {error && <p className="text-sm font-medium text-destructive">{error}</p>}
    </div>
  );
}
