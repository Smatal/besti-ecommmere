import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/backend/lib/admin-auth";
import { StudioEmbed } from "@/frontend/components/admin/StudioEmbed";

export const revalidate = 0;

export default async function StudioPage() {
  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect("/admin/login?next=/studio");
  }

  return (
    <div style={{ height: "100vh", width: "100vw", position: "relative" }}>
      <StudioEmbed basePath="/studio" />
    </div>
  );
}
