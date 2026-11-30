import type { Metadata } from "next";
import { ReceiptForm } from "@/features/inventory/components/receipt-form";
import { getLocationOptions, getSuppliers } from "@/features/inventory/queries";
import { getProduct } from "@/features/products/queries";
import type { SearchItem } from "@/lib/catalog/types";
import { isManager } from "@/lib/roles";
import { requireUser, withData } from "@/server/auth/guard";

export const metadata: Metadata = { title: "Nhập hàng" };

export default async function ReceivePage({ searchParams }: { searchParams: Promise<{ sp?: string }> }) {
  const { sp } = await searchParams;
  const [user, [locations, suppliers, product]] = await withData(
    requireUser(),
    Promise.all([getLocationOptions(), getSuppliers(), sp ? getProduct(sp) : Promise.resolve(null)]),
  );

  // Mở từ trang mặt hàng ("Nhập thêm hàng này") → điền sẵn dòng đầu
  const initialProduct: SearchItem | null = product?.isActive
    ? {
        id: product.id,
        sku: product.sku,
        name: product.name,
        imageUrl: product.images[0]?.url ?? null,
        unitName: product.unitName,
        allowDecimal: product.allowDecimal,
        totalQuantity: product.totalQuantity,
        locations: product.stock.map((s) => ({ id: s.location_id, code: s.code, quantity: s.quantity })),
        minStock: product.minStock,
        categoryName: product.categoryName,
        brandName: product.brandName,
        materialName: product.materialName,
        countryName: product.countryName,
        connectionA: product.connectionA,
        connectionB: product.connectionB,
        tempMin: product.tempMin,
        tempMax: product.tempMax,
      }
    : null;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <h1 className="text-3xl font-bold">Nhập hàng</h1>
        <p className="text-base text-muted-foreground">
          Mỗi dòng: chọn mặt hàng → chọn vị trí cất → nhập số lượng. Bấm “Kiểm tra & nhập kho” để xem lại trước khi lưu.
        </p>
      </div>
      {locations.length === 0 ? (
        <p className="rounded-2xl border bg-background p-8 text-center text-lg">
          Chưa có kệ nào để cất hàng. Quản trị cần tạo kho, khu, kệ ở mục Kho & Kệ trước.
        </p>
      ) : (
        <ReceiptForm locations={locations} suppliers={suppliers} initialProduct={initialProduct} canCreate={isManager(user.role)} />
      )}
    </div>
  );
}
