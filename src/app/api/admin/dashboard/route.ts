
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { getSessionToken } from "@/lib/sessionAuth";
import { connectDB } from "@/lib/db";
import Order from "@/models/Order";
import Product from "@/models/Product";
import User from "@/models/User";

export async function GET(request: NextRequest) {
  try {
    // Verify admin access using the current tab's session.
    const token = getSessionToken(request);
    const auth = await requireAdmin(token);

    if (!auth.user) {
      return auth.response;
    }

    await connectDB();

    // Fetch dashboard statistics.
    const [
      totalOrders,
      totalCustomers,
      totalProducts,
      revenueResult,
      recentOrders,
    ] = await Promise.all([
      Order.countDocuments(),

      User.countDocuments({ role: "customer" }),

      Product.countDocuments(),

      Order.aggregate([
        {
          $match: {
            paymentStatus: { $regex: /^paid$/i },
          },
        },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$total" },
          },
        },
      ]),

      Order.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select(
          "orderId customer.name total status paymentStatus items createdAt"
        )
        .lean(),
    ]);

    const totalRevenue = revenueResult[0]?.totalRevenue || 0;

    // Prepare recent orders.
    const formattedOrders = recentOrders.map((order) => ({
      orderId: order.orderId,
      customerName: order.customer.name,
      total: order.total,
      status: order.status,
      paymentStatus: order.paymentStatus,
      itemCount: order.items.reduce(
        (sum, item) => sum + item.quantity,
        0
      ),
      createdAt: order.createdAt,
    }));

    return NextResponse.json(
      {
        success: true,
        statistics: {
          totalRevenue,
          totalOrders,
          totalCustomers,
          totalProducts,
        },
        recentOrders: formattedOrders,
      },
      {
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("Admin Dashboard API Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch dashboard data.",
      },
      { status: 500 }
    );
  }
}
