import { NextRequest, NextResponse } from "next/server";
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

function isValidOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");

  return Boolean(origin && origin === request.nextUrl.origin);
}

function isValidBody(
  body: unknown
): body is Record<string, unknown> {
  return (
    typeof body === "object" &&
    body !== null &&
    !Array.isArray(body)
  );
}

export async function GET(request: NextRequest) {
  try {
    const token = getSessionToken(request);
    const auth = await requireAdmin(token);

    if (auth.response) {
      return NextResponse.json(
        {
          success: false,
          message: "Admin authentication required.",
        },
        {
          status: auth.response.status,
          headers: NO_STORE_HEADERS,
        }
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
        headers: NO_STORE_HEADERS,
      }
    );
  } catch (error) {
    console.error("Admin Orders GET Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch orders.",
      },
      {
        status: 500,
        headers: NO_STORE_HEADERS,
      }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    if (!isValidOrigin(request)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid request origin.",
        },
        {
          status: 403,
          headers: NO_STORE_HEADERS,
        }
      );
    }

    const token = getSessionToken(request);
    const auth = await requireAdmin(token);

    if (auth.response) {
      return NextResponse.json(
        {
          success: false,
          message: "Admin authentication required.",
        },
        {
          status: auth.response.status,
          headers: NO_STORE_HEADERS,
        }
      );
    }

    const body: unknown = await request.json();

    if (!isValidBody(body)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid request body.",
        },
        {
          status: 400,
          headers: NO_STORE_HEADERS,
        }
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
      return NextResponse.json(
        {
          success: false,
          message: "Order ID and status are required.",
        },
        {
          status: 400,
          headers: NO_STORE_HEADERS,
        }
      );
    }

    if (!ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid order status.",
        },
        {
          status: 400,
          headers: NO_STORE_HEADERS,
        }
      );
    }

    await connectDB();

    const updatedOrder = await Order.findOneAndUpdate(
      { orderId },
      { $set: { status } },
      {
        new: true,
        runValidators: true,
      }
    ).lean();

    if (!updatedOrder) {
      return NextResponse.json(
        {
          success: false,
          message: "Order not found.",
        },
        {
          status: 404,
          headers: NO_STORE_HEADERS,
        }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Order status updated successfully.",
        order: updatedOrder,
      },
      {
        headers: NO_STORE_HEADERS,
      }
    );
  } catch (error) {
    console.error("Admin Orders PATCH Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to update order status.",
      },
      {
        status: 500,
        headers: NO_STORE_HEADERS,
      }
    );
  }
}