import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import type { Role } from "@/lib/roles";
import { createServerSupabase } from "@/server/supabase/server";

export type CurrentUser = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  mustChangePassword: boolean;
};

/**
 * strict = false: kiểm tra chữ ký phiên đăng nhập NGAY TẠI MÁY CHỦ WEB (getClaims, không gọi mạng;
 *   phiên dùng khoá kiểu cũ thì Supabase tự chuyển sang hỏi Auth).
 * strict = true: hỏi Supabase Auth xem phiên còn sống không. Dùng cho quản lý tài khoản, mật khẩu.
 * Cả hai đều đọc quyền + trạng thái từ database, nên khoá tài khoản có hiệu lực ngay.
 */
async function loadUser(strict: boolean): Promise<CurrentUser | null> {
  await connection(); // luôn chạy theo từng request, không bao giờ cache trang cần đăng nhập
  if (!isSupabaseConfigured) return null;
  const supabase = await createServerSupabase();

  let id: string | undefined;
  let email: string | undefined;
  if (strict) {
    const { data } = await supabase.auth.getUser();
    id = data.user?.id;
    email = data.user?.email;
  } else {
    const { data } = await supabase.auth.getClaims();
    id = data?.claims.sub;
    email = data?.claims.email;
  }
  if (!id) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, status, must_change_password")
    .eq("id", id)
    .single();

  if (!profile || profile.status !== "active") return null;

  return {
    id,
    email: email ?? "",
    fullName: profile.full_name,
    role: profile.role as Role,
    mustChangePassword: profile.must_change_password,
  };
}

/** Người đang đăng nhập, hoặc null. Cache trong 1 request. */
export const getCurrentUser = cache(() => loadUser(false));

/** Như trên nhưng hỏi thẳng Supabase Auth (chậm hơn, chặt hơn) */
export const getCurrentUserStrict = cache(() => loadUser(true));

/** Dùng trong page/layout/action: bắt buộc đăng nhập */
export async function requireUser(options: { allowPasswordChange?: boolean } = {}) {
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap");
  if (user.mustChangePassword && !options.allowPasswordChange) redirect("/doi-mat-khau-lan-dau");
  return user;
}

/**
 * Dùng trong Server Action: trả về người dùng nếu đủ quyền, ngược lại null
 * (action tự trả fail(...) thay vì redirect).
 */
export async function authorizeAction(roles?: Role[], options: { strict?: boolean } = {}): Promise<CurrentUser | null> {
  const user = await (options.strict ? getCurrentUserStrict() : getCurrentUser());
  if (!user || user.mustChangePassword) return null;
  if (roles && !roles.includes(user.role)) return null;
  return user;
}

/**
 * Đọc dữ liệu SONG SONG với kiểm tra đăng nhập cho trang mở nhanh hơn.
 * Chỉ dùng khi dữ liệu đọc bằng client của người dùng (RLS bảo vệ), KHÔNG dùng với service_role.
 * Luôn chờ kiểm tra quyền xong trước, nên người không đủ quyền được chuyển trang thay vì thấy lỗi.
 */
export async function withData<T>(guard: Promise<CurrentUser>, data: Promise<T>): Promise<[CurrentUser, T]> {
  data.catch(() => {}); // lỗi (nếu có) sẽ được ném lại ở dòng return
  const user = await guard;
  return [user, await data];
}

/** Bắt buộc có 1 trong các role. Sai role → về trang chủ */
export async function requireRole(roles: Role[]) {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect("/tim-hang?loi=khong-co-quyen");
  return user;
}
