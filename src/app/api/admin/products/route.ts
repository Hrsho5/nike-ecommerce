import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Product from "@/models/Product";
import { requireAdmin } from "@/lib/adminAuth";
import { getSessionToken } from "@/lib/sessionAuth";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

async function verifyAdmin(request: NextRequest) {
  const token = getSessionToken(request);
  return await requireAdmin(token);
}

function isValidStock(stock: unknown): stock is number {
  return (
    typeof stock === "number" &&
    Number.isInteger(stock) &&
    stock >= 0
  );
}

function isValidOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");

  return Boolean(origin && origin === request.nextUrl.origin);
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

export async function GET(request: NextRequest) {
  try {
    const auth = await verifyAdmin(request);

    if (auth.response) {
      return auth.response;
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
        headers: NO_STORE_HEADERS,
      }
    );
  } catch (error) {
    console.error("Fetch products error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch products",
      },
      {
        status: 500,
        headers: NO_STORE_HEADERS,
      }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isValidOrigin(request)) {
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

    const auth = await verifyAdmin(request);

    if (auth.response) {
      return auth.response;
    }

    const body: unknown = await request.json();

    if (!isValidBody(body)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid product details.",
        },
        {
          status: 400,
          headers: NO_STORE_HEADERS,
        }
      );
    }

    const {
      id,
      name,
      category,
      price,
      image,
      description,
      collection,
      stock = 0,
    } = body;

    const productId = Number(id);

    if (
      !Number.isInteger(productId) ||
      productId <= 0 ||
      typeof name !== "string" ||
      !name.trim() ||
      typeof category !== "string" ||
      !category.trim() ||
      price === undefined ||
      price === null ||
      !String(price).trim() ||
      typeof image !== "string" ||
      !image.trim() ||
      !isValidStock(stock)
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Please provide valid product details and stock quantity",
        },
        {
          status: 400,
          headers: NO_STORE_HEADERS,
        }
      );
    }

    await connectDB();

    const existingProduct = await Product.findOne({
      id: productId,
    });

    if (existingProduct) {
      return NextResponse.json(
        {
          success: false,
          message: "Product ID already exists",
        },
        {
          status: 409,
          headers: NO_STORE_HEADERS,
        }
      );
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
      collection:
        typeof collection === "string"
          ? collection.trim()
          : "",
      stock,
    });

    console.log("CREATED PRODUCT:", product.toObject());

    return NextResponse.json(
      {
        success: true,
        message: "Product added successfully",
        product,
      },
      {
        status: 201,
        headers: NO_STORE_HEADERS,
      }
    );
  } catch (error) {
    console.error("Add product error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to add product",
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
    if (!isValidOrigin(request)) {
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

    const auth = await verifyAdmin(request);

    if (auth.response) {
      return auth.response;
    }

    const body: unknown = await request.json();

    if (!isValidBody(body)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid product details.",
        },
        {
          status: 400,
          headers: NO_STORE_HEADERS,
        }
      );
    }

    const {
      id,
      name,
      category,
      price,
      image,
      description,
      collection,
      stock,
    } = body;

    const productId = Number(id);

    if (
      !Number.isInteger(productId) ||
      productId <= 0 ||
      typeof name !== "string" ||
      !name.trim() ||
      typeof category !== "string" ||
      !category.trim() ||
      price === undefined ||
      price === null ||
      !String(price).trim() ||
      typeof image !== "string" ||
      !image.trim() ||
      !isValidStock(stock)
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Please provide valid product details and stock quantity",
        },
        {
          status: 400,
          headers: NO_STORE_HEADERS,
        }
      );
    }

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
      collection:
        typeof collection === "string"
          ? collection.trim()
          : "",
      stock,
    };

    const updatedProduct = await Product.findOneAndUpdate(
      {
        id: productId,
      },
      {
        $set: updateFields,
      },
      {
        new: true,
        runValidators: true,
        strict: true,
      }
    );

    if (!updatedProduct) {
      return NextResponse.json(
        {
          success: false,
          message: "Product not found",
        },
        {
          status: 404,
          headers: NO_STORE_HEADERS,
        }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Product updated successfully",
        product: updatedProduct,
      },
      {
        headers: NO_STORE_HEADERS,
      }
    );
  } catch (error) {
    console.error("Update product error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to update product",
      },
      {
        status: 500,
        headers: NO_STORE_HEADERS,
      }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (!isValidOrigin(request)) {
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

    const auth = await verifyAdmin(request);

    if (auth.response) {
      return auth.response;
    }

    const body: unknown = await request.json();

    if (!isValidBody(body)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid request details.",
        },
        {
          status: 400,
          headers: NO_STORE_HEADERS,
        }
      );
    }

    const productId = Number(body.id);

    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Please provide a valid product ID",
        },
        {
          status: 400,
          headers: NO_STORE_HEADERS,
        }
      );
    }

    await connectDB();

    const deletedProduct = await Product.findOneAndDelete({
      id: productId,
    });

    if (!deletedProduct) {
      return NextResponse.json(
        {
          success: false,
          message: "Product not found",
        },
        {
          status: 404,
          headers: NO_STORE_HEADERS,
        }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Product deleted successfully",
        product: deletedProduct,
      },
      {
        headers: NO_STORE_HEADERS,
      }
    );
  } catch (error) {
    console.error("Delete product error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to delete product",
      },
      {
        status: 500,
        headers: NO_STORE_HEADERS,
      }
    );
  }
}