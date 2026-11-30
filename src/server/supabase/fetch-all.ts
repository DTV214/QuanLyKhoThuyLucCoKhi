import "server-only";

const PAGE = 1000;

type PageResult = { data: unknown[] | null; error: { message: string } | null };

/**
 * Supabase chỉ trả tối đa 1.000 dòng mỗi lần đọc và KHÔNG báo là còn thiếu.
 * Hàm này đọc lần lượt từng trang đến hết. Câu truy vấn phải có .order() theo cột duy nhất.
 * Vượt `max` dòng thì báo lỗi, không cắt bớt âm thầm.
 */
export async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<PageResult>, max = 50_000): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    rows.push(...((data ?? []) as T[]));
    if (rows.length > max) throw new TooManyRowsError(max);
    if ((data?.length ?? 0) < PAGE) return rows;
  }
}

export class TooManyRowsError extends Error {
  constructor(readonly max: number) {
    super(`Quá nhiều dữ liệu (hơn ${max} dòng)`);
  }
}
