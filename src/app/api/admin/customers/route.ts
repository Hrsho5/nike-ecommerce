import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { getSessionToken } from "@/lib/sessionAuth";
import { connectDB } from "@/lib/db";
import User from "@/models/User";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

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

    const customers = await User.find({
      role: "customer",
    })
      .select("name email createdAt")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(
      {
        success: true,
        count: customers.length,
        customers,
      },
      {
        headers: NO_STORE_HEADERS,
      }
    );
  } catch (error) {
    console.error("Admin Customers GET Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch customers.",
      },
      {
        status: 500,
        headers: NO_STORE_HEADERS,
      }
    );
  }
}