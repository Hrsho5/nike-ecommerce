
import { NextRequest, NextResponse } from "next/server";
import { isValidRequestOrigin } from "@/lib/requestOrigin";
import { connectDB } from "@/lib/db";
import Product from "@/models/Product";
import { requireAdmin } from "@/lib/adminAuth";
import { getSessionToken } from "@/lib/sessionAuth";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

type ValidProductBody = Record<string, unknown> & {
  name: string;
  category: string;
  price: string | number;
  image: string;
  stock: number;
};

async function verifyAdmin(request: NextRequest) {
  const token = getSessionToken(request);
  return requireAdmin(token);
}

function errorResponse(message: string, status: number) {
  return NextResponse.json(
    { success: false, message },
    {
      status,
      headers: NO_STORE_HEADERS,
    }
  );
}

function isValidStock(stock: unknown): stock is number {
  return (
    typeof stock === "number" &&
    Number.isSafeInteger(stock) &&
    stock >= 0
  );
}

function isValidBody(
  body: unknown
): body is Record<string, unknown> {
  return (
    typeof body === "object" &&
    body !== null &&
    !Array.isArray(body)
  );
}

function getProductId(value: unknown): number | null {
  if (
    typeof value !== "number" &&
    typeof value !== "string"
  ) {
    return null;
  }

  if (
    typeof value === "string" &&
    !/^\d+$/.test(value.trim())
  ) {
    return null;
  }

  const id = Number(value);

  return Number.isSafeInteger(id) && id > 0
    ? id
    : null;
}

function isValidProductDetails(
  body: Record<string, unknown>
): body is ValidProductBody {
  const {
    name,
    category,
    price,
    image,
    stock,
  } = body;

  return (
    typeof name === "string" &&
    name.trim().length > 0 &&
    name.trim().length <= 200 &&
    typeof category === "string" &&
    category.trim().length > 0 &&
    category.trim().length <= 100 &&
    (typeof price === "string" ||
      typeof price === "number") &&
    String(price).trim().length > 0 &&
    String(price).trim().length <= 50 &&
    typeof image === "string" &&
    image.trim().length > 0 &&
    image.trim().length <= 2048 &&
    isValidStock(stock)
  );
}

export async function GET(request: NextRequest) {
  try {
    const auth = await verifyAdmin(request);

    if (auth.response) {
      return errorResponse(
        "Admin authentication required.",
        auth.response.status
      );
    }

    await connectDB();

    const products = await Product.find()
      .sort({ id: 1 })
      .lean();

    return NextResponse.json(
      {
        success: true,
        products,
      },
      {
        status: 200,
        headers: NO_STORE_HEADERS,
      }
    );
  } catch (error) {
    console.error("Fetch products error:", error);

    return errorResponse(
      "Failed to fetch products.",
      500
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isValidRequestOrigin(request)) {
      return errorResponse("Invalid request origin.", 403);
    }

    const auth = await verifyAdmin(request);

    if (auth.response) {
      return errorResponse(
        "Admin authentication required.",
        auth.response.status
      );
    }

    const body: unknown = await request.json().catch(() => null);

    if (!isValidBody(body)) {
      return errorResponse("Invalid product details.", 400);
    }

    const productDetails: Record<string, unknown> = {
      ...body,
      stock: body.stock === undefined ? 0 : body.stock,
    };

    const productId = getProductId(body.id);

    if (
      productId === null ||
      !isValidProductDetails(productDetails)
    ) {
      return errorResponse(
        "Please provide valid product details and stock quantity.",
        400
      );
    }

    const {
      name,
      category,
      price,
      image,
      description,
      productCollection,
      stock,
    } = productDetails;

    await connectDB();

    const existingProduct = await Product.findOne({
      id: productId,
    });

    if (existingProduct) {
      return errorResponse("Product ID already exists.", 409);
    }

    const product = await Product.create({
      id: productId,
      name: name.trim(),
      category: category.trim(),
      price: String(price).trim(),
      image: image.trim(),
      description:
        typeof description === "string"
          ? description.trim()
          : "",
      productCollection:
        typeof productCollection === "string"
          ? productCollection.trim()
          : "",
      stock,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Product added successfully.",
        product,
      },
      {
        status: 201,
        headers: NO_STORE_HEADERS,
      }
    );
  } catch (error) {
    console.error("Add product error:", error);

    return errorResponse("Failed to add product.", 500);
  }
}

export async function PUT(request: NextRequest) {
  try {
    if (!isValidRequestOrigin(request)) {
      return errorResponse("Invalid request origin.", 403);
    }

    const auth = await verifyAdmin(request);

    if (auth.response) {
      return errorResponse(
        "Admin authentication required.",
        auth.response.status
      );
    }

    const body: unknown = await request.json().catch(() => null);

    if (!isValidBody(body)) {
      return errorResponse("Invalid product details.", 400);
    }

    const productId = getProductId(body.id);

    if (
      productId === null ||
      !isValidProductDetails(body)
    ) {
      return errorResponse(
        "Please provide valid product details and stock quantity.",
        400
      );
    }

    const {
      name,
      category,
      price,
      image,
      description,
      productCollection,
      stock,
    } = body;

    await connectDB();

    const updateFields = {
      name: name.trim(),
      category: category.trim(),
      price: String(price).trim(),
      image: image.trim(),
      description:
        typeof description === "string"
          ? description.trim()
          : "",
      productCollection:
        typeof productCollection === "string"
          ? productCollection.trim()
          : "",
      stock,
    };

    const updatedProduct = await Product.findOneAndUpdate(
      { id: productId },
      { $set: updateFields },
      {
        new: true,
        runValidators: true,
        strict: true,
      }
    );

    if (!updatedProduct) {
      return errorResponse("Product not found.", 404);
    }

    return NextResponse.json(
      {
        success: true,
        message: "Product updated successfully.",
        product: updatedProduct,
      },
      {
        status: 200,
        headers: NO_STORE_HEADERS,
      }
    );
  } catch (error) {
    console.error("Update product error:", error);

    return errorResponse("Failed to update product.", 500);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (!isValidRequestOrigin(request)) {
      return errorResponse("Invalid request origin.", 403);
    }

    const auth = await verifyAdmin(request);

    if (auth.response) {
      return errorResponse(
        "Admin authentication required.",
        auth.response.status
      );
    }

    const body: unknown = await request.json().catch(() => null);

    if (!isValidBody(body)) {
      return errorResponse("Invalid request details.", 400);
    }

    const productId = getProductId(body.id);

    if (productId === null) {
      return errorResponse(
        "Please provide a valid product ID.",
        400
      );
    }

    await connectDB();

    const deletedProduct = await Product.findOneAndDelete({
      id: productId,
    });

    if (!deletedProduct) {
      return errorResponse("Product not found.", 404);
    }

    return NextResponse.json(
      {
        success: true,
        message: "Product deleted successfully.",
        product: deletedProduct,
      },
      {
        status: 200,
        headers: NO_STORE_HEADERS,
      }
    );
  } catch (error) {
    console.error("Delete product error:", error);

    return errorResponse("Failed to delete product.", 500);
  }
}
