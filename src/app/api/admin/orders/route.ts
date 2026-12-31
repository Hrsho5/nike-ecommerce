
import { NextRequest, NextResponse } from "next/server";
import { isValidRequestOrigin } from "@/lib/requestOrigin";
import { requireAdmin } from "@/lib/adminAuth";
import { getSessionToken } from "@/lib/sessionAuth";
import { connectDB } from "@/lib/db";
import Order from "@/models/Order";

const ALLOWED_STATUSES = [
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
];

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

function isValidBody(
  body: unknown
): body is Record<string, unknown> {
  return (
    typeof body === "object" &&
    body !== null &&
    !Array.isArray(body)
  );
}

function errorResponse(message: string, status: number) {
  return NextResponse.json(
    {
      success: false,
      message,
    },
    {
      status,
      headers: NO_STORE_HEADERS,
    }
  );
}

export async function GET(request: NextRequest) {
  try {
    const token = getSessionToken(request);
    const auth = await requireAdmin(token);

    if (auth.response) {
      return errorResponse(
        "Admin authentication required.",
        auth.response.status
      );
    }

    await connectDB();

    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(
      {
        success: true,
        count: orders.length,
        orders,
      },
      {
        status: 200,
        headers: NO_STORE_HEADERS,
      }
    );
  } catch (error) {
    console.error("Admin Orders GET Error:", error);

    return errorResponse(
      "Unable to fetch orders.",
      500
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    // Prevent cross-origin order modifications.
    if (!isValidRequestOrigin(request)) {
      return errorResponse(
        "Invalid request origin.",
        403
      );
    }

    const token = getSessionToken(request);
    const auth = await requireAdmin(token);

    if (auth.response) {
      return errorResponse(
        "Admin authentication required.",
        auth.response.status
      );
    }

    // Safely parse the request body.
    const body: unknown = await request.json().catch(() => null);

    if (!isValidBody(body)) {
      return errorResponse(
        "Invalid request body.",
        400
      );
    }

    const orderId =
      typeof body.orderId === "string"
        ? body.orderId.trim()
        : "";

    const status =
      typeof body.status === "string"
        ? body.status.trim()
        : "";

    if (!orderId || !status) {
      return errorResponse(
        "Order ID and status are required.",
        400
      );
    }

    if (orderId.length > 100) {
      return errorResponse(
        "Invalid order ID.",
        400
      );
    }

    if (!ALLOWED_STATUSES.includes(status)) {
      return errorResponse(
        "Invalid order status.",
        400
      );
    }

    await connectDB();

    const updatedOrder = await Order.findOneAndUpdate(
      { orderId },
      {
        $set: {
          status,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    ).lean();

    if (!updatedOrder) {
      return errorResponse(
        "Order not found.",
        404
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Order status updated successfully.",
        order: updatedOrder,
      },
      {
        status: 200,
        headers: NO_STORE_HEADERS,
      }
    );
  } catch (error) {
    console.error("Admin Orders PATCH Error:", error);

    return errorResponse(
      "Unable to update order status.",
      500
    );
  }
}
