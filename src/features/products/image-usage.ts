import "server-only";

import { destroyImages, isOwnProductImage } from "@/server/cloudinary";
import type { createServerSupabase } from "@/server/supabase/server";

type Db = Awaited<ReturnType<typeof createServerSupabase>>;

/** Những ảnh KHÔNG thuộc mặt hàng nào. Không chắc chắn (lỗi mạng…) thì coi là đang dùng. */
export async function findUnusedImages(supabase: Db, publicIds: string[]): Promise<string[]> {
  const checks = await Promise.all(
    [...new Set(publicIds)].filter(isOwnProductImage).map(async (publicId) => {
      const { count, error } = await supabase
        .from("products")
        .select("id", { count: "exact", head: true })
        .contains("images", JSON.stringify([{ publicId }]));
      return !error && count === 0 ? publicId : null;
    }),
  );
  return checks.filter((id): id is string => id !== null);
}

/** Xoá trên Cloudinary những ảnh không còn mặt hàng nào dùng. Dọn dẹp lỗi không làm hỏng thao tác chính. */
export async function destroyUnusedImages(supabase: Db, publicIds: string[]) {
  if (publicIds.length === 0) return;
  try {
    await destroyImages(await findUnusedImages(supabase, publicIds));
  } catch (e) {
    console.error("[images.cleanup]", e);
  }
}
