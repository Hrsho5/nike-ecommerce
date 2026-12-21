
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Product from "@/models/Product";
import { requireAdmin } from "@/lib/adminAuth";

async function verifyAdmin(request: NextRequest) {
  const token = request.headers
    .get("authorization")
    ?.replace("Bearer ", "");

  return await requireAdmin(token);
}

function isValidStock(stock: unknown): boolean {
  return (
    typeof stock === "number" &&
    Number.isInteger(stock) &&
    stock >= 0
  );
}

export async function GET(request: NextRequest) {
  try {
    const auth = await verifyAdmin(request);

    if (auth.response) return auth.response;

    await connectDB();

    const products = await Product.find().sort({ id: 1 }).lean();

    return NextResponse.json({
      success: true,
      products,
    });
  } catch (error) {
    console.error("Fetch products error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch products" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await verifyAdmin(request);

    if (auth.response) return auth.response;

    const body = await request.json();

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

    console.log("ADMIN PRODUCT CREATE BODY:", body);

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
          message: "Please provide valid product details and stock quantity",
        },
        { status: 400 }
      );
    }

    await connectDB();

    const existingProduct = await Product.findOne({ id: productId });

    if (existingProduct) {
      return NextResponse.json(
        { success: false, message: "Product ID already exists" },
        { status: 409 }
      );
    }

    const product = await Product.create({
      id: productId,
      name: name.trim(),
      category: category.trim(),
      price: String(price).trim(),
      image: image.trim(),
      description:
        typeof description === "string" ? description.trim() : "",
      collection:
        typeof collection === "string" ? collection.trim() : "",
      stock,
    });

    console.log("CREATED PRODUCT:", product.toObject());

    return NextResponse.json(
      {
        success: true,
        message: "Product added successfully",
        product,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Add product error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to add product" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await verifyAdmin(request);

    if (auth.response) return auth.response;

    const body = await request.json();

    console.log("ADMIN PRODUCT UPDATE BODY:", body);
    console.log("RECEIVED STOCK VALUE:", body.stock);
    console.log("RECEIVED STOCK TYPE:", typeof body.stock);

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
          message: "Please provide valid product details and stock quantity",
        },
        { status: 400 }
      );
    }

    await connectDB();

    const updateFields = {
      name: name.trim(),
      category: category.trim(),
      price: String(price).trim(),
      image: image.trim(),
      description:
        typeof description === "string" ? description.trim() : "",
      collection:
        typeof collection === "string" ? collection.trim() : "",
      stock: stock,
    };

    console.log("FIELDS BEING SAVED:", updateFields);

    const updatedProduct = await Product.findOneAndUpdate(
      { id: productId },
      { $set: updateFields },
      {
        new: true,
        runValidators: true,
        strict: true,
      }
    );

    console.log(
      "UPDATED PRODUCT FROM DATABASE:",
      updatedProduct?.toObject()
    );

    if (!updatedProduct) {
      return NextResponse.json(
        { success: false, message: "Product not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Product updated successfully",
      product: updatedProduct,
    });
  } catch (error) {
    console.error("Update product error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to update product" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await verifyAdmin(request);

    if (auth.response) return auth.response;

    const body = await request.json();
    const productId = Number(body.id);

    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json(
        { success: false, message: "Please provide a valid product ID" },
        { status: 400 }
      );
    }

    await connectDB();

    const deletedProduct = await Product.findOneAndDelete({
      id: productId,
    });

    if (!deletedProduct) {
      return NextResponse.json(
        { success: false, message: "Product not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Product deleted successfully",
      product: deletedProduct,
    });
  } catch (error) {
    console.error("Delete product error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to delete product" },
      { status: 500 }
    );
  }
}
