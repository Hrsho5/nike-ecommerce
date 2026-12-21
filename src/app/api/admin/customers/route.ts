
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { getSessionToken } from "@/lib/sessionAuth";
import { connectDB } from "@/lib/db";
import User from "@/models/User";

export async function GET(request: NextRequest) {
  try {
    const token = getSessionToken(request);
    const auth = await requireAdmin(token);

    if (!auth.user) {
      return auth.response;
    }

    await connectDB();

    const customers = await User.find({ role: "customer" })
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
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Admin Customers GET Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch customers.",
      },
      { status: 500 }
    );
  }
}
