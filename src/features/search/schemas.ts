import { z } from "zod";

/** Bộ lọc tìm hàng trên máy chủ. Phía máy người dùng: readFilters trong lib/catalog/types.ts */
export const searchFiltersSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  kho: z.uuid().optional().catch(undefined),
  loai: z.uuid().optional().catch(undefined),
  hang: z.uuid().optional().catch(undefined),
  vatlieu: z.uuid().optional().catch(undefined),
  xuatxu: z.uuid().optional().catch(undefined),
  moichat: z.string().trim().max(40).optional().catch(undefined),
  nhietdo: z.coerce.number().min(-273).max(2000).optional().catch(undefined),
  daunoi: z.string().trim().max(40).optional().catch(undefined),
  conhang: z.enum(["1"]).optional().catch(undefined),
  saphet: z.enum(["1"]).optional().catch(undefined),
  so: z.coerce.number().int().min(30).max(100).optional().catch(undefined),
});
export type SearchFilters = z.infer<typeof searchFiltersSchema>;
