import { NextResponse } from "next/server";
import { authorizeAction } from "@/server/auth/guard";
import { signProductUpload } from "@/server/cloudinary";

// POST /api/upload/signature → chữ ký upload ảnh mặt hàng (mọi tài khoản đang hoạt động; gắn ảnh vào mặt hàng vẫn kiểm tra quyền riêng)
export async function POST() {
  const user = await authorizeAction();
  if (!user) return NextResponse.json({ error: "Hãy đăng nhập lại để tải ảnh" }, { status: 403 });
  try {
    return NextResponse.json(signProductUpload(), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[upload.signature]", e);
    return NextResponse.json({ error: "Chưa cấu hình Cloudinary" }, { status: 500 });
  }
}
