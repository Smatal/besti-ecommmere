import { NextResponse } from "next/server";
import { ImportService } from "@/backend/services/import.service";
import { getCurrentAdmin, STORE_MANAGER_ROLES } from "@/backend/lib/admin-auth";

export async function GET() {
  try {
    const admin = await getCurrentAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!(STORE_MANAGER_ROLES as readonly string[]).includes(admin.role)) {
      return NextResponse.json({ error: "Forbidden: your admin role cannot import products" }, { status: 403 });
    }
    const buffer = await ImportService.generateTemplateBuffer();

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Disposition": 'attachment; filename="bestie_cares_products_template.xlsx"',
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      },
    });
  } catch (error: any) {
    console.error("[TemplateRoute] Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to generate template" },
      { status: 500 }
    );
  }
}
