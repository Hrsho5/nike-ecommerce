
import { NextRequest, NextResponse } from "next/server";
import { isValidRequestOrigin } from "@/lib/requestOrigin";
import { connectDB } from "@/lib/db";
import { getSessionToken, getSessionUser } from "@/lib/sessionAuth";
import Cart from "@/models/Cart";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

type CartItemInput = {
  id: number;
  name: string;
  price: string;
  image: string;
  size: string;
  quantity: number;
};

function isValidCartItem(item: unknown): item is CartItemInput {
  if (
    !item ||
    typeof item !== "object" ||
    Array.isArray(item)
  ) {
    return false;
  }

  const cartItem = item as Record<string, unknown>;

  return (
    Number.isSafeInteger(cartItem.id) &&
    (cartItem.id as number) > 0 &&
    typeof cartItem.name === "string" &&
    cartItem.name.trim().length > 0 &&
    cartItem.name.length <= 200 &&
    typeof cartItem.price === "string" &&
    cartItem.price.length <= 50 &&
    typeof cartItem.image === "string" &&
    cartItem.image.length <= 2048 &&
    typeof cartItem.size === "string" &&
    cartItem.size.trim().length > 0 &&
    cartItem.size.length <= 30 &&
    Number.isSafeInteger(cartItem.quantity) &&
    (cartItem.quantity as number) >= 1 &&
    (cartItem.quantity as number) <= 100
  );
}

export async function GET(request: NextRequest) {
  try {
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
          headers: NO_STORE_HEADERS,
        }
      );
    }

    await connectDB();

    const cart = await Cart.findOne({
      userId: user.id,
    }).lean();

    return NextResponse.json(
      {
        success: true,
        userId: user.id,
        items: cart?.items || [],
      },
      {
        status: 200,
        headers: NO_STORE_HEADERS,
      }
    );
  } catch (error) {
    console.error("Fetch cart error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch cart.",
      },
      {
        status: 500,
        headers: NO_STORE_HEADERS,
      }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    // Prevent cross-origin cart modifications.
    if (!isValidRequestOrigin(request)) {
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
    const user = await getSessionUser(token);

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Please log in first.",
        },
        {
          status: 401,
          headers: NO_STORE_HEADERS,
        }
      );
    }

    // Safely parse the request body.
    const body: unknown = await request.json().catch(() => null);

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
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

    const requestBody = body as Record<string, unknown>;
    const items = requestBody.items;
    const expectedUserId = requestBody.expectedUserId;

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
        {
          status: 409,
          headers: NO_STORE_HEADERS,
        }
      );
    }

    if (!Array.isArray(items)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid cart items.",
        },
        {
          status: 400,
          headers: NO_STORE_HEADERS,
        }
      );
    }

    // Avoid unexpectedly large cart payloads.
    if (items.length > 100) {
      return NextResponse.json(
        {
          success: false,
          message: "Your cart contains too many items.",
        },
        {
          status: 400,
          headers: NO_STORE_HEADERS,
        }
      );
    }

    for (const item of items) {
      if (!isValidCartItem(item)) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid cart item.",
          },
          {
            status: 400,
            headers: NO_STORE_HEADERS,
          }
        );
      }
    }

    await connectDB();

    const cart = await Cart.findOneAndUpdate(
      {
        userId: user.id,
      },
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
      {
        status: 200,
        headers: NO_STORE_HEADERS,
      }
    );
  } catch (error) {
    console.error("Save cart error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to save cart.",
      },
      {
        status: 500,
        headers: NO_STORE_HEADERS,
      }
    );
  }
}
