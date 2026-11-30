import { AlertTriangle, Boxes, FileSpreadsheet, PackageMinus, PackagePlus, PackageX } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatQty } from "@/lib/format";
import { SCROLL_ROW } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { DailyRow, LowStockRow, Summary, TopOutRow } from "../queries";
import { RANGES } from "../constants";
import { ActivityChart } from "./activity-chart";

type Props = {
  summary: Summary;
  daily: DailyRow[];
  top: TopOutRow[];
  low: LowStockRow[];
  days: number;
  from: string;
  today: string;
};

/** Toàn bộ trang Báo cáo (chỉ nhận dữ liệu, không tự đọc database) */
export function ReportView({ summary: s, daily, top, low, days, from, today }: Props) {
  const needAttention = s.out_of_stock + s.low_stock;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Tile icon={Boxes} label="Mặt hàng đang bán" value={s.products_active} note={`${formatQty(s.locations_used)} vị trí có hàng`} className="col-span-2 lg:col-span-1" />
        <Tile icon={PackageX} label="Hết hàng" value={s.out_of_stock} tone={s.out_of_stock ? "text-destructive" : undefined} />
        <Tile icon={AlertTriangle} label="Sắp hết" value={s.low_stock} tone={s.low_stock ? "text-amber-700" : undefined} />
        <Tile icon={PackagePlus} label="Nhập hôm nay" value={s.today_in_lines} note={`dòng, ${formatQty(s.today_in_docs)} phiếu`} />
        <Tile icon={PackageMinus} label="Lấy hôm nay" value={s.today_out_count} note={`lượt, ${formatQty(s.today_out_people)} người`} />
      </div>

      <nav className={SCROLL_ROW} aria-label="Khoảng thời gian">
        {RANGES.map((n) => (
          <Link
            key={n}
            href={`/bao-cao?ngay=${n}`}
            scroll={false}
            aria-current={n === days ? "true" : undefined}
            className={cn(
              "flex h-11 shrink-0 items-center rounded-full border px-5 text-base whitespace-nowrap",
              n === days ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted",
            )}
          >
            {n} ngày qua
          </Link>
        ))}
      </nav>

      <div className="grid gap-5 lg:grid-cols-2 [&>*]:min-w-0">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Nhập và lấy hàng theo ngày</CardTitle>
            <CardDescription className="text-base">Đếm số lần thao tác, không tính thao tác đã huỷ.</CardDescription>
          </CardHeader>
          <CardContent>
            <ActivityChart data={daily} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Hàng được lấy nhiều nhất</CardTitle>
            <CardDescription className="text-base">Xếp theo số lượt lấy, vì mỗi hàng có đơn vị tính khác nhau.</CardDescription>
          </CardHeader>
          <CardContent>
            {top.length === 0 ? (
              <p className="text-base text-muted-foreground">Chưa có ai lấy hàng trong {days} ngày qua.</p>
            ) : (
              <ol className="divide-y">
                {top.map((p, i) => (
                  <li key={p.id}>
                    <Link href={`/mat-hang/${p.id}`} className="flex min-h-14 items-center gap-3 py-2 hover:bg-muted">
                      <span className="w-7 shrink-0 text-center text-lg font-bold text-muted-foreground">{i + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 text-base font-medium">{p.name}</span>
                        <span className="block text-sm text-muted-foreground">
                          Đã lấy {formatQty(p.totalOut)}, còn {formatQty(p.totalNow)} {p.unit.toLowerCase()}
                        </span>
                      </span>
                      <span className="shrink-0 text-lg font-bold">{formatQty(p.times)} lượt</span>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Cần nhập thêm</CardTitle>
          <CardDescription className="text-base">
            Hàng đã hết hoặc còn bằng / dưới mức tồn tối thiểu.
            {needAttention > low.length && ` Đang hiện ${low.length} trong ${needAttention} mặt hàng, xuất Excel để xem đủ.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {low.length === 0 ? (
            <p className="text-base text-muted-foreground">Không có mặt hàng nào sắp hết.</p>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2 [&>*]:min-w-0">
              {low.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-xl border p-3">
                  <Link href={`/mat-hang/${p.id}`} className="min-w-0 flex-1 basis-40">
                    <span className="line-clamp-2 text-base font-medium hover:underline">{p.name}</span>
                    <span className={cn("block text-base font-semibold", p.total === 0 ? "text-destructive" : "text-amber-700")}>
                      {p.total === 0 ? "Hết hàng" : `Còn ${formatQty(p.total)} ${p.unit.toLowerCase()}`}
                      {p.minStock > 0 && <span className="font-normal text-muted-foreground"> (tối thiểu {formatQty(p.minStock)})</span>}
                    </span>
                  </Link>
                  <Button asChild variant="outline" size="xl">
                    <Link href={`/nhap-hang?sp=${p.id}`}>
                      <PackagePlus /> Nhập
                    </Link>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Xuất Excel</CardTitle>
          <CardDescription className="text-base">Tải tệp .xlsx về máy, mở bằng Excel hoặc Google Trang tính.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 lg:grid-cols-2">
          <div className="flex flex-col justify-between gap-4 rounded-xl border p-4">
            <div>
              <p className="text-lg font-semibold">Tồn kho hiện tại</p>
              <p className="text-base text-muted-foreground">Gồm 2 trang tính: tổng tồn từng mặt hàng và tồn theo từng vị trí kệ.</p>
            </div>
            <Button asChild size="xl">
              {/* Thẻ a thường: đây là tải tệp, không phải chuyển trang */}
              <a href="/api/bao-cao/ton-kho" download>
                <FileSpreadsheet /> Tải Excel tồn kho
              </a>
            </Button>
          </div>
          <form action="/api/bao-cao/nhap-xuat" method="get" className="space-y-4 rounded-xl border p-4">
            <p className="text-lg font-semibold">Lịch sử nhập / xuất</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="xl-tu" className="text-base">Từ ngày</Label>
                <Input id="xl-tu" name="tu" type="date" required defaultValue={from} max={today} className="h-12 rounded-xl px-3 text-base" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="xl-den" className="text-base">Đến ngày</Label>
                <Input id="xl-den" name="den" type="date" required defaultValue={today} max={today} className="h-12 rounded-xl px-3 text-base" />
              </div>
            </div>
            <Button type="submit" size="xl" className="w-full">
              <FileSpreadsheet /> Tải Excel nhập / xuất
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function Tile({ icon: Icon, label, value, note, tone, className }: {
  icon: typeof Boxes;
  label: string;
  value: number;
  note?: string;
  tone?: string;
  className?: string;
}) {
  return (
    <div className={cn("rounded-2xl border bg-background p-4", className)}>
      <p className="flex items-center gap-2 text-base text-muted-foreground">
        <Icon className="size-5 shrink-0" /> {label}
      </p>
      <p className={cn("text-3xl font-bold", tone)}>{formatQty(value)}</p>
      {note && <p className="text-sm text-muted-foreground">{note}</p>}
    </div>
  );
}
