import { NextResponse } from "next/server";
import { getCurrentAdmin, STORE_MANAGER_ROLES } from "@/backend/lib/admin-auth";
import { CatalogAdminService, CatalogValidationError } from "@/backend/services/catalog-admin.service";

/** Upload a product image to the catalog's asset store. Returns its asset id and URL. */
export async function POST(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!(STORE_MANAGER_ROLES as readonly string[]).includes(admin.role)) {
    return NextResponse.json({ error: "Forbidden: your admin role cannot upload product images" }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("image");
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "Choose an image to upload" }, { status: 400 });
    }
    const uploaded = await CatalogAdminService.uploadProductImage(file);
    return NextResponse.json(uploaded, { status: 201 });
  } catch (error) {
    if (error instanceof CatalogValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("[POST /api/admin/products/image] Error:", error);
    return NextResponse.json({ error: "Image upload failed. Please try again." }, { status: 500 });
  }
}
