
import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Order from "@/models/Order";

export async function GET(request: NextRequest) {
  try {
    // Check login session
    const token = request.cookies.get("nike_session")?.value;

    if (!token) {
      return NextResponse.json(
        { success: false, message: "Please log in first." },
        { status: 401 }
      );
    }

    // Verify JWT secret
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      throw new Error("JWT_SECRET is not configured.");
    }

    // Verify session token
    let decoded: { userId: string };

    try {
      decoded = jwt.verify(token, jwtSecret) as {
        userId: string;
      };
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid or expired session." },
        { status: 401 }
      );
    }

    await connectDB();

    // Find logged-in customer
    const user = await User.findById(decoded.userId);

    if (!user) {
      return NextResponse.json(
        { success: false, message: "User not found." },
        { status: 404 }
      );
    }

    // Fetch only this customer's orders
    const orders = await Order.find({
      userId: user._id,
    }).sort({ createdAt: -1 }).lean();

    return NextResponse.json({
      success: true,
      count: orders.length,
      orders: JSON.parse(JSON.stringify(orders)),
    });
  } catch (error) {
    console.error("My Orders API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to fetch your orders." },
      { status: 500 }
    );
  }
}
