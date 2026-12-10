import { NextRequest, NextResponse } from "next/server";
import { OrderService } from "@/backend/services/order.service";
import { apiSuccess, apiError } from "@/shared/types/api.types";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const phone = req.nextUrl.searchParams.get("phone") || "";
    const digits = phone.replace(/\D/g, "");

    if (!id) {
      return NextResponse.json(apiError("Order ID is required", "MISSING_ID"), { status: 400 });
    }
    if (digits.length < 10) {
      return NextResponse.json(
        apiError("Phone verification (?phone=...) is required: the full 10-digit mobile number", "VERIFICATION_REQUIRED"),
        { status: 400 }
      );
    }

    const order = await OrderService.getOrderDetails(id.trim().toUpperCase(), digits);
    if (!order) {
      return NextResponse.json(apiError("Order not found", "NOT_FOUND"), { status: 404 });
    }

    return NextResponse.json(apiSuccess(order), { status: 200 });
  } catch (error) {
    console.error("[GET /api/orders/[id]] Unexpected error:", error);
    return NextResponse.json(apiError("Internal Server Error", "INTERNAL_ERROR"), { status: 500 });
  }
}
