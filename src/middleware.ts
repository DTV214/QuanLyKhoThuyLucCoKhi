import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isSupabaseConfigured, publicEnv } from "@/lib/env";

// Trang không cần đăng nhập
const PUBLIC_PATHS = ["/dang-nhap", "/quen-mat-khau", "/dat-lai-mat-khau", "/auth/callback"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  // Chưa cấu hình Supabase: chỉ cho xem trang đăng nhập (sẽ hiện hướng dẫn cấu hình)
  if (!isSupabaseConfigured) {
    return isPublic ? NextResponse.next() : NextResponse.redirect(new URL("/dang-nhap", request.url));
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Kiểm tra chữ ký phiên tại chỗ; phiên sắp hết hạn thì tự làm mới và ghi lại cookie
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  // API dùng fetch: trả 401 thay vì chuyển sang trang đăng nhập (HTML)
  if (!user && pathname.startsWith("/api/hang-hoa")) {
    return NextResponse.json({ error: "Hãy đăng nhập lại" }, { status: 401 });
  }

  if (!user && !isPublic) {
    const url = new URL("/dang-nhap", request.url);
    if (pathname !== "/") url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  // KHÔNG chuyển /dang-nhap → /tim-hang ở đây: chữ ký phiên còn hạn không có nghĩa tài khoản còn hoạt động.
  // Tài khoản vừa bị khoá sẽ bị chuyển qua lại mãi giữa 2 trang. Trang đăng nhập tự kiểm tra cả trạng thái.
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|logo.svg|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)"],
};
