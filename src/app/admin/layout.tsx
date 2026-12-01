import { AdminLayoutClient } from "@/frontend/components/admin/AdminLayoutClient";
import { getCurrentAdmin } from "@/backend/lib/admin-auth";

export const metadata = {
  title: "Bestie Cares Admin Portal",
  description: "Clinical Storefront and Inventory Management System",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getCurrentAdmin();

  if (!admin) {
    return <>{children}</>;
  }

  return <AdminLayoutClient admin={admin}>{children}</AdminLayoutClient>;
}

