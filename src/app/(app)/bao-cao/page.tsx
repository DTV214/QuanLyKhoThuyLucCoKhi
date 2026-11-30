import type { Metadata } from "next";
import { ReportView } from "@/features/reports/components/report-view";
import { getReport } from "@/features/reports/queries";
import { reportFiltersSchema } from "@/features/reports/schemas";
import { shiftDate, todayISO } from "@/lib/date";
import { requireRole, withData } from "@/server/auth/guard";

export const metadata: Metadata = { title: "Báo cáo" };

export default async function ReportPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { ngay: days } = reportFiltersSchema.parse(await searchParams);
  const today = todayISO();
  const from = shiftDate(today, -(days - 1)); // tính cả hôm nay
  const [, report] = await withData(requireRole(["owner", "admin"]), getReport(from, today));

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div>
        <h1 className="text-3xl font-bold">Báo cáo</h1>
        <p className="text-base text-muted-foreground">Tình hình kho hôm nay và hoạt động nhập, lấy hàng.</p>
      </div>
      <ReportView {...report} days={days} from={from} today={today} />
    </div>
  );
}
