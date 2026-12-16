import { notFound } from "next/navigation";
import { adminGetKitForEdit, adminGetKitProductOptions } from "@/backend/actions/admin/kit.actions";
import { KitForm } from "@/frontend/components/admin/KitForm";

export const revalidate = 0;

export default async function AdminEditKitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [kit, products] = await Promise.all([
    adminGetKitForEdit(decodeURIComponent(id)),
    adminGetKitProductOptions(),
  ]);
  if (!kit) notFound();
  return <KitForm mode="edit" kit={kit} products={products} />;
}
