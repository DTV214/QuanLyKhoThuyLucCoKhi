import type { Metadata } from "next";
import { ProductForm } from "@/features/products/components/product-form";
import { getProductFormOptions } from "@/features/products/queries";
import { requireRole, withData } from "@/server/auth/guard";

export const metadata: Metadata = { title: "Thêm mặt hàng" };

export default async function NewProductPage() {
  const [, options] = await withData(requireRole(["owner", "admin"]), getProductFormOptions());
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <h1 className="text-3xl font-bold">Thêm mặt hàng</h1>
        <p className="text-base text-muted-foreground">
          Chụp ảnh ở mục 1, điền mục 2 là lưu được. Các mục còn lại điền càng đủ thì tìm kiếm và lọc càng chính xác.
        </p>
      </div>
      <ProductForm product={null} options={options} />
    </div>
  );
}
