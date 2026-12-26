import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Product from "@/models/Product";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

export async function GET() {
  try {
    await connectDB();

    const products = await Product.find()
      .sort({ id: 1 })
      .lean();

    return NextResponse.json(
      {
        success: true,
        count: products.length,
        products,
      },
      {
        headers: NO_STORE_HEADERS,
      }
    );
  } catch (error) {
    console.error("Products fetching error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch products.",
      },
      {
        status: 500,
        headers: NO_STORE_HEADERS,
      }
    );
  }
}