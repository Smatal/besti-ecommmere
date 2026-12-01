import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/backend/lib/admin-auth";
import { AdminProductImportClient } from "@/frontend/components/admin/AdminProductImportClient";

export const revalidate = 0;

export default async function AdminProductImportPage() {
  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  return <AdminProductImportClient />;
}
