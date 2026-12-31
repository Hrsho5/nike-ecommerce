
import { NextRequest, NextResponse } from "next/server";
import { isValidRequestOrigin } from "@/lib/requestOrigin";
import { connectDB } from "@/lib/db";
import Order from "@/models/Order";
import Product from "@/models/Product";
import {
  getSessionToken,
  getSessionUser,
} from "@/lib/sessionAuth";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

interface ValidatedCartItem {
  productId: number;
  quantity: number;
  size: string;
}

interface OrderItem {
  productId: number;
  name: string;
  price: string;
  image: string;
  size: string;
  quantity: number;
}

function errorResponse(
  message: string,
  status: number
) {
  return NextResponse.json(
    {
      success: false,
      message,
    },
    {
      status,
      headers: NO_STORE_HEADERS,
    }
  );
}

export async function POST(request: NextRequest) {
  const reservedProducts: {
    id: number;
    quantity: number;
  }[] = [];

  const restoreStock = async () => {
    while (reservedProducts.length > 0) {
      const item =
        reservedProducts[reservedProducts.length - 1];

      const result = await Product.updateOne(
        { id: item.id },
        { $inc: { stock: item.quantity } }
      );

      if (result.matchedCount !== 1) {
        throw new Error(
          `Unable to restore stock for product ${item.id}.`
        );
      }

      reservedProducts.pop();
    }
  };

  try {
    // Prevent cross-origin order creation.
    if (!isValidRequestOrigin(request)) {
      return errorResponse("Invalid request origin.", 403);
    }

    // Verify the current browser session.
    const token = getSessionToken(request);
    const user = await getSessionUser(token);

    if (!user) {
      return errorResponse(
        "Please login before placing an order.",
        401
      );
    }

    await connectDB();

    // Safely parse the request body.
    const body: unknown = await request.json().catch(() => null);

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return errorResponse("Invalid order details.", 400);
    }

    const requestBody = body as Record<string, unknown>;
    const customer = requestBody.customer;
    const items = requestBody.items;

    if (
      !customer ||
      typeof customer !== "object" ||
      Array.isArray(customer) ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return errorResponse(
        "Customer details and cart items are required.",
        400
      );
    }

    if (items.length > 100) {
      return errorResponse(
        "Your order contains too many items.",
        400
      );
    }

    const customerDetails =
      customer as Record<string, unknown>;

    const requiredFields = [
      "phone",
      "address",
      "city",
      "state",
      "pincode",
    ];

    const invalidCustomerDetails = requiredFields.some(
      (field) => {
        const value = customerDetails[field];

        return (
          typeof value !== "string" ||
          !value.trim() ||
          value.length > 250
        );
      }
    );

    if (invalidCustomerDetails) {
      return errorResponse(
        "Please provide valid customer details.",
        400
      );
    }

    // Validate cart items and aggregate quantities by product ID.
    const validatedItems: ValidatedCartItem[] = [];
    const totalQuantityByProduct = new Map<number, number>();

    for (const item of items) {
      if (
        !item ||
        typeof item !== "object" ||
        Array.isArray(item)
      ) {
        return errorResponse("Invalid cart item.", 400);
      }

      const cartItem = item as Record<string, unknown>;

      const productId = Number(cartItem.id);
      const quantity = Number(cartItem.quantity);

      if (
        !Number.isSafeInteger(productId) ||
        productId <= 0 ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1 ||
        quantity > 100 ||
        typeof cartItem.size !== "string" ||
        !cartItem.size.trim() ||
        cartItem.size.length > 30
      ) {
        return errorResponse("Invalid cart item.", 400);
      }

      validatedItems.push({
        productId,
        quantity,
        size: cartItem.size.trim(),
      });

      const previousQuantity =
        totalQuantityByProduct.get(productId) || 0;

      const combinedQuantity =
        previousQuantity + quantity;

      if (!Number.isSafeInteger(combinedQuantity)) {
        return errorResponse(
          "Invalid cart quantity.",
          400
        );
      }

      totalQuantityByProduct.set(
        productId,
        combinedQuantity
      );
    }

    // Fetch each distinct product once.
    const productIds = Array.from(
      totalQuantityByProduct.keys()
    );

    const products = await Product.find({
      id: { $in: productIds },
    }).lean();

    const productById = new Map(
      products.map((product) => [product.id, product])
    );

    // Validate requested quantity against current stock.
    for (const [
      productId,
      totalQuantity,
    ] of totalQuantityByProduct) {
      const product = productById.get(productId);

      if (!product) {
        return errorResponse(
          `Product ${productId} was not found.`,
          404
        );
      }

      const availableStock = product.stock ?? 0;

      if (availableStock <= 0) {
        return errorResponse(
          `${product.name} is out of stock. Please remove it from your cart.`,
          409
        );
      }

      if (totalQuantity > availableStock) {
        return errorResponse(
          `Only ${availableStock} units of ${product.name} are available. Please update your cart quantity.`,
          409
        );
      }
    }

    // Build order items using trusted product information from MongoDB.
    const orderItems: OrderItem[] = [];
    let subtotal = 0;

    for (const item of validatedItems) {
      const product = productById.get(item.productId);

      if (!product) {
        throw new Error(
          `Product ${item.productId} could not be loaded.`
        );
      }

      const numericPrice = Number(
        product.price.replace(/[₹,]/g, "")
      );

      if (
        !Number.isFinite(numericPrice) ||
        numericPrice < 0
      ) {
        throw new Error(
          "Invalid product price in database."
        );
      }

      subtotal += numericPrice * item.quantity;

      orderItems.push({
        productId: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        size: item.size,
        quantity: item.quantity,
      });
    }

    if (!Number.isFinite(subtotal)) {
      throw new Error("Invalid order subtotal.");
    }

    // Atomically reserve stock once per distinct product.
    for (const [
      productId,
      totalQuantity,
    ] of totalQuantityByProduct) {
      const product = productById.get(productId);

      if (!product) {
        throw new Error(
          `Product ${productId} could not be loaded.`
        );
      }

      const updatedProduct =
        await Product.findOneAndUpdate(
          {
            id: productId,
            stock: { $gte: totalQuantity },
          },
          {
            $inc: {
              stock: -totalQuantity,
            },
          },
          {
            new: true,
          }
        );

      if (!updatedProduct) {
        // Restore any stock already reserved.
        await restoreStock();

        const latestProduct = await Product.findOne({
          id: productId,
        }).lean();

        const availableStock = latestProduct?.stock ?? 0;

        return errorResponse(
          availableStock <= 0
            ? `${product.name} is now out of stock. Please remove it from your cart.`
            : `Only ${availableStock} units of ${product.name} are currently available. Please update your cart.`,
          409
        );
      }

      reservedProducts.push({
        id: productId,
        quantity: totalQuantity,
      });
    }

    // Create the order after stock has been reserved.
    const orderId = `NIKE-${Date.now()}`;
    const shipping = 0;
    const total = subtotal + shipping;

    const newOrder = await Order.create({
      userId: user.id,
      orderId,

      customer: {
        name: user.name,
        email: user.email,
        phone: (customerDetails.phone as string).trim(),
        address: (customerDetails.address as string).trim(),
        city: (customerDetails.city as string).trim(),
        state: (customerDetails.state as string).trim(),
        pincode: (customerDetails.pincode as string).trim(),
      },

      items: orderItems,
      subtotal,
      shipping,
      total,
      status: "Pending",
      paymentStatus: "Unpaid",
    });

    // Order successfully created. Keep the deducted stock.
    reservedProducts.length = 0;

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
      {
        status: 201,
        headers: NO_STORE_HEADERS,
      }
    );
  } catch (error) {
    console.error("Order creation error:", error);

    // Restore any stock reservations that remain.
    if (reservedProducts.length > 0) {
      try {
        await restoreStock();
      } catch (restoreError) {
        console.error(
          "Stock restoration error:",
          restoreError
        );
      }
    }

    return errorResponse(
      "Failed to place your order.",
      500
    );
  }
}
