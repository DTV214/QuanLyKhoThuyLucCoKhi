import type { Metadata } from "next";
import { CreateUserDialog } from "@/features/users/components/create-user-dialog";
import { UsersView } from "@/features/users/components/users-view";
import { listUsers } from "@/features/users/queries";
import { requireRole, withData } from "@/server/auth/guard";

export const metadata: Metadata = { title: "Người dùng" };

export default async function UsersPage() {
  const [actor, users] = await withData(requireRole(["owner", "admin"]), listUsers());

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Người dùng</h1>
          <p className="text-base text-muted-foreground">
            {actor.role === "owner"
              ? "Tạo tài khoản, phân quyền, khoá tài khoản cho Quản trị và Nhân viên."
              : "Tạo và quản lý tài khoản Nhân viên."}
          </p>
        </div>
        <CreateUserDialog allowAdmin={actor.role === "owner"} />
      </div>
      <UsersView users={users} actor={{ id: actor.id, role: actor.role }} />
    </div>
  );
}
