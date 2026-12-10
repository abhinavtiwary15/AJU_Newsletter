import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import AdminUsersClient from "./AdminUsersClient";

export const metadata = {
  title: "User Management | Admin Portal",
  description: "Manage university user roles and credentials",
};

export default async function AdminUsersPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/auth/signin?callbackUrl=/admin/users");
  }

  if (session.user.role !== "ADMIN") {
    redirect("/");
  }

  return <AdminUsersClient currentUserId={session.user.id} />;
}
