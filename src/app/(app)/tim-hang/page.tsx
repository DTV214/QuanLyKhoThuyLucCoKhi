import type { Metadata } from "next";
import { PackagePlus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { GridPattern } from "@/components/magic/grid-pattern";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ResultsSkeleton } from "@/features/search/components/results-skeleton";
import { SearchView } from "@/features/search/components/search-view";
import { isManager, ROLE_LABEL } from "@/lib/roles";
import { requireUser } from "@/server/auth/guard";

export const metadata: Metadata = { title: "Tìm hàng" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const { loi } = await searchParams;
  const canEdit = isManager(user.role);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <section className="bg-brand-gradient relative overflow-hidden rounded-3xl px-5 py-6 text-white sm:px-8 sm:py-8">
        <GridPattern className="text-white/[0.06]" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-white/80">Xin chào, {user.fullName}</p>
            <h1 className="text-2xl font-bold sm:text-3xl">Bạn cần tìm hàng gì?</h1>
          </div>
          {canEdit && (
            <Button asChild size="xl" variant="secondary" className="w-full sm:w-auto">
              <Link href="/mat-hang/moi">
                <PackagePlus /> Thêm mặt hàng
              </Link>
            </Button>
          )}
        </div>
      </section>

      {loi === "khong-co-quyen" && (
        <Alert variant="destructive">
          <AlertDescription className="text-base">
            Tài khoản của bạn ({ROLE_LABEL[user.role]}) không có quyền vào trang vừa mở. Cần quyền khác thì liên hệ ông chủ.
          </AlertDescription>
        </Alert>
      )}

      <Suspense fallback={<ResultsSkeleton />}>
        <SearchView canEdit={canEdit} />
      </Suspense>
    </div>
  );
}
