import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSessionToken, getSessionUser } from "@/lib/sessionAuth";
import Cart from "@/models/Cart";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

export async function GET(request: NextRequest) {
  try {
    const token = getSessionToken(request);
    const user = await getSessionUser(token);

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Please log in first." },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    await connectDB();

    const cart = await Cart.findOne({ userId: user.id }).lean();

    return NextResponse.json(
      {
        success: true,
        userId: user.id,
        items: cart?.items || [],
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error("Fetch cart error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to fetch cart." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    // Protect cookie-authenticated cart updates against cross-origin requests.
    const origin = request.headers.get("origin");

    if (!origin || origin !== request.nextUrl.origin) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid request origin.",
        },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const token = getSessionToken(request);
    const user = await getSessionUser(token);

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Please log in first." },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const body = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, message: "Invalid request body." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const items = body.items;
    const expectedUserId = body.expectedUserId;

    // Prevent a request started under one account from saving
    // its cart to another account after the shared cookie changes.
    if (
      typeof expectedUserId !== "string" ||
      expectedUserId !== user.id
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Your account session changed. Please refresh your cart.",
        },
        { status: 409, headers: NO_STORE_HEADERS }
      );
    }

    if (!Array.isArray(items)) {
      return NextResponse.json(
        { success: false, message: "Invalid cart items." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    for (const item of items) {
      if (
        !item ||
        typeof item !== "object" ||
        !Number.isInteger(item.id) ||
        item.id <= 0 ||
        typeof item.name !== "string" ||
        typeof item.price !== "string" ||
        typeof item.image !== "string" ||
        typeof item.size !== "string" ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1
      ) {
        return NextResponse.json(
          { success: false, message: "Invalid cart item." },
          { status: 400, headers: NO_STORE_HEADERS }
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

    return NextResponse.json(
      {
        success: true,
        message: "Cart saved successfully.",
        userId: user.id,
        items: cart.items,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error("Save cart error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to save cart." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}