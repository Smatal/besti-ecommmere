import { adminGetKits } from "@/backend/actions/admin/kit.actions";
import { KitTableClient } from "@/frontend/components/admin/KitTableClient";

export const revalidate = 0;

export default async function AdminKitsPage() {
  const kits = await adminGetKits();
  return <KitTableClient kits={kits} />;
}
