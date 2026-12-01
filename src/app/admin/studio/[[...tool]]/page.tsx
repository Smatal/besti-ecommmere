import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/backend/lib/admin-auth";
import { StudioEmbed } from "@/frontend/components/admin/StudioEmbed";

export const revalidate = 0;

export default async function AdminStudioPage() {
  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  return (
    <div
      style={{
        height: "calc(100vh - 112px)",
        borderRadius: "12px",
        overflow: "hidden",
        border: "1px solid #e2e8f0",
      }}
    >
      <StudioEmbed basePath="/admin/studio" />
    </div>
  );
}
