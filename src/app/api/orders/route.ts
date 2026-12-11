
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Order from "@/models/Order";
import Product from "@/models/Product";
import User from "@/models/User";
import jwt from "jsonwebtoken";

export async function POST(request: NextRequest) {
  try {
    // Verify login session
    const token = request.cookies.get("nike_session")?.value;

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          message: "Please login before placing an order.",
        },
        { status: 401 }
      );
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is missing.");
    }

    let decoded: { userId: string };

    try {
      decoded = jwt.verify(token, secret) as { userId: string };
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Your session has expired. Please login again.",
        },
        { status: 401 }
      );
    }

    await connectDB();

    // Find the authenticated customer
    const user = await User.findById(decoded.userId);

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "User account not found. Please login again.",
        },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { customer, items } = body;

    // Validate customer details and cart items
    if (
      !customer ||
      typeof customer !== "object" ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Customer details and cart items are required.",
        },
        { status: 400 }
      );
    }

    const requiredFields = [
      "phone",
      "address",
      "city",
      "state",
      "pincode",
    ];

    const missingField = requiredFields.some(
      (field) =>
        typeof customer[field] !== "string" ||
        !customer[field].trim()
    );

    if (missingField) {
      return NextResponse.json(
        {
          success: false,
          message: "Please provide all customer details.",
        },
        { status: 400 }
      );
    }

    const orderItems: {
      productId: number;
      name: string;
      price: string;
      image: string;
      size: string;
      quantity: number;
    }[] = [];

    let subtotal = 0;

    // Verify each product using MongoDB
    for (const item of items) {
      const productId = Number(item.id);
      const quantity = Number(item.quantity);

      if (
        !Number.isInteger(productId) ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        typeof item.size !== "string" ||
        !item.size.trim()
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid cart item.",
          },
          { status: 400 }
        );
      }

      const product = await Product.findOne({
        id: productId,
      }).lean();

      if (!product) {
        return NextResponse.json(
          {
            success: false,
            message: `Product ${productId} was not found.`,
          },
          { status: 404 }
        );
      }

      // Calculate price using database price
      const numericPrice = Number(
        product.price.replace(/[₹,]/g, "")
      );

      if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        throw new Error("Invalid product price in database.");
      }

      subtotal += numericPrice * quantity;

      orderItems.push({
        productId: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        size: item.size.trim(),
        quantity,
      });
    }

    // Create and save the order
    const orderId = `NIKE-${Date.now()}`;
    const shipping = 0;
    const total = subtotal + shipping;

    const newOrder = await Order.create({
      userId: user._id,
      orderId,

      customer: {
        name: user.name,
        email: user.email,
        phone: customer.phone.trim(),
        address: customer.address.trim(),
        city: customer.city.trim(),
        state: customer.state.trim(),
        pincode: customer.pincode.trim(),
      },

      items: orderItems,
      subtotal,
      shipping,
      total,
      status: "Pending",
      paymentStatus: "Unpaid",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Order placed successfully!",
        order: {
          orderId: newOrder.orderId,
          subtotal: newOrder.subtotal,
          shipping: newOrder.shipping,
          total: newOrder.total,
          status: newOrder.status,
          paymentStatus: newOrder.paymentStatus,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Order creation error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to place your order.",
      },
      { status: 500 }
    );
  }
}
