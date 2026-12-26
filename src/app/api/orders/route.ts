
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Order from "@/models/Order";
import Product from "@/models/Product";
import {
  getSessionToken,
  getSessionUser,
} from "@/lib/sessionAuth";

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

export async function POST(request: NextRequest) {
  const reservedProducts: {
    id: number;
    quantity: number;
  }[] = [];

  const restoreStock = async () => {
    while (reservedProducts.length > 0) {
      const item = reservedProducts[reservedProducts.length - 1];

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
    // Validate the request origin to protect cookie-authenticated orders.
    const origin = request.headers.get("origin");

    if (!origin || origin !== request.nextUrl.origin) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid request origin.",
        },
        {
          status: 403,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    // Verify the current browser session.
    const token = getSessionToken(request);
    const user = await getSessionUser(token);

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Please login before placing an order.",
        },
        {
          status: 401,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    await connectDB();

    const body = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid order details.",
        },
        { status: 400 }
      );
    }

    const { customer, items } = body;

    if (
      !customer ||
      typeof customer !== "object" ||
      Array.isArray(customer) ||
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

    // Validate cart items and aggregate quantities by product ID.
    const validatedItems: ValidatedCartItem[] = [];
    const totalQuantityByProduct = new Map<number, number>();

    for (const item of items) {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid cart item.",
          },
          { status: 400 }
        );
      }

      const productId = Number(item.id);
      const quantity = Number(item.quantity);

      if (
        !Number.isSafeInteger(productId) ||
        !Number.isSafeInteger(quantity) ||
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

      validatedItems.push({
        productId,
        quantity,
        size: item.size.trim(),
      });

      const previousQuantity =
        totalQuantityByProduct.get(productId) || 0;

      const combinedQuantity = previousQuantity + quantity;

      if (!Number.isSafeInteger(combinedQuantity)) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid cart quantity.",
          },
          { status: 400 }
        );
      }

      totalQuantityByProduct.set(
        productId,
        combinedQuantity
      );
    }

    // Fetch each distinct product once.
    const productIds = Array.from(totalQuantityByProduct.keys());

    const products = await Product.find({
      id: { $in: productIds },
    }).lean();

    const productById = new Map(
      products.map((product) => [product.id, product])
    );

    // Validate requested quantity against current stock.
    for (const [productId, totalQuantity] of totalQuantityByProduct) {
      const product = productById.get(productId);

      if (!product) {
        return NextResponse.json(
          {
            success: false,
            message: `Product ${productId} was not found.`,
          },
          { status: 404 }
        );
      }

      const availableStock = product.stock ?? 0;

      if (availableStock <= 0) {
        return NextResponse.json(
          {
            success: false,
            message: `${product.name} is out of stock. Please remove it from your cart.`,
          },
          { status: 409 }
        );
      }

      if (totalQuantity > availableStock) {
        return NextResponse.json(
          {
            success: false,
            message: `Only ${availableStock} units of ${product.name} are available. Please update your cart quantity.`,
          },
          { status: 409 }
        );
      }
    }

    // Build order items using product information from MongoDB.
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

      if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        throw new Error("Invalid product price in database.");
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
    for (const [productId, totalQuantity] of totalQuantityByProduct) {
      const product = productById.get(productId);

      if (!product) {
        throw new Error(
          `Product ${productId} could not be loaded.`
        );
      }

      const updatedProduct = await Product.findOneAndUpdate(
        {
          id: productId,
          stock: { $gte: totalQuantity },
        },
        {
          $inc: { stock: -totalQuantity },
        },
        {
          new: true,
        }
      );

      if (!updatedProduct) {
        await restoreStock();

        const latestProduct = await Product.findOne({
          id: productId,
        }).lean();

        const availableStock = latestProduct?.stock ?? 0;

        return NextResponse.json(
          {
            success: false,
            message:
              availableStock <= 0
                ? `${product.name} is now out of stock. Please remove it from your cart.`
                : `Only ${availableStock} units of ${product.name} are currently available. Please update your cart.`,
          },
          {
            status: 409,
            headers: { "Cache-Control": "no-store" },
          }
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
        headers: { "Cache-Control": "no-store" },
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

    return NextResponse.json(
      {
        success: false,
        message: "Failed to place your order.",
      },
      { status: 500 }
    );
  }
}
