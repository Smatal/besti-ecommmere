import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/backend/lib/admin-auth";
import { AdminLoginForm } from "@/frontend/components/admin/AdminLoginForm";

export const revalidate = 0;

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const admin = await getCurrentAdmin();
  if (admin) {
    redirect("/admin/dashboard");
  }

  const { next } = await searchParams;
  return <AdminLoginForm nextPath={next} />;
}

