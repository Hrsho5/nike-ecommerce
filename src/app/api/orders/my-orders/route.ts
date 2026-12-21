
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Order from "@/models/Order";
import {
  getSessionToken,
  getSessionUser,
} from "@/lib/sessionAuth";

export async function GET(request: NextRequest) {
  try {
    // Verify the current tab's session.
    const token = getSessionToken(request);
    const user = await getSessionUser(token);

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Please log in first.",
        },
        {
          status: 401,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    await connectDB();

    // Fetch only this customer's orders.
    const orders = await Order.find({
      userId: user.id,
    })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(
      {
        success: true,
        count: orders.length,
        orders: JSON.parse(JSON.stringify(orders)),
      },
      {
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("My Orders API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch your orders.",
      },
      { status: 500 }
    );
  }
}
