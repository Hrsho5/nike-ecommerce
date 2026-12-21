
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSessionToken, getSessionUser } from "@/lib/sessionAuth";
import Cart from "@/models/Cart";

export async function GET(request: NextRequest) {
  try {
    const token = getSessionToken(request);
    const user = await getSessionUser(token);

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Please log in first." },
        { status: 401 }
      );
    }

    await connectDB();

    const cart = await Cart.findOne({ userId: user.id }).lean();

    return NextResponse.json({
      success: true,
      items: cart?.items || [],
    });
  } catch (error) {
    console.error("Fetch cart error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to fetch cart." },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const token = getSessionToken(request);
    const user = await getSessionUser(token);

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Please log in first." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const items = body.items;

    if (!Array.isArray(items)) {
      return NextResponse.json(
        { success: false, message: "Invalid cart items." },
        { status: 400 }
      );
    }

    for (const item of items) {
      if (
        !Number.isInteger(item.id) ||
        typeof item.name !== "string" ||
        typeof item.price !== "string" ||
        typeof item.image !== "string" ||
        typeof item.size !== "string" ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1
      ) {
        return NextResponse.json(
          { success: false, message: "Invalid cart item." },
          { status: 400 }
        );
      }
    }

    await connectDB();

    const cart = await Cart.findOneAndUpdate(
      { userId: user.id },
      {
        $set: {
          items,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return NextResponse.json({
      success: true,
      message: "Cart saved successfully.",
      items: cart.items,
    });
  } catch (error) {
    console.error("Save cart error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to save cart." },
      { status: 500 }
    );
  }
}
