import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Product from "@/models/Product";
import { requireAdmin } from "@/lib/adminAuth";
import { getSessionToken } from "@/lib/sessionAuth";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

const products = [
  {
    id: 1,
    name: "Nike Air Max Pulse",
    category: "Men's Shoes",
    price: "₹12,999",
    image:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800",
    description:
      "Comfortable everyday sneakers with a modern design.",
    productCollection: "Popular",
  },
  {
    id: 2,
    name: "Nike Air Force 1",
    category: "Men's Shoes",
    price: "₹9,995",
    image:
      "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=800",
    description:
      "Classic sneakers with timeless streetwear style.",
    productCollection: "Popular",
  },
  {
    id: 3,
    name: "Nike Running Shoes",
    category: "Women's Shoes",
    price: "₹10,499",
    image:
      "https://images.unsplash.com/photo-1495555961986-6d4c1ecb7be3?w=800",
    description:
      "Lightweight running shoes designed for everyday comfort.",
    productCollection: "New",
  },
  {
    id: 4,
    name: "Nike Sports Sneakers",
    category: "Unisex Shoes",
    price: "₹8,999",
    image:
      "https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800",
    description:
      "Versatile sneakers for sports and casual wear.",
    productCollection: "New",
  },
  {
    id: 5,
    name: "Nike Kids Revolution 7",
    category: "Kids' Shoes",
    price: "₹4,995",
    image:
      "https://images.unsplash.com/photo-1514989940723-e8e51635b782?w=800",
    description:
      "Comfortable everyday footwear for kids.",
    productCollection: "Kids",
  },
  {
    id: 6,
    name: "Nike Kids Court Legacy",
    category: "Kids' Shoes",
    price: "₹3,995",
    image:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800",
    description:
      "Classic court-inspired sneakers for kids.",
    productCollection: "Kids",
  },
  {
    id: 7,
    name: "Nike Kids Flex Runner",
    category: "Kids' Shoes",
    price: "₹4,499",
    image:
      "https://images.unsplash.com/photo-1508609349937-5ec4ae374ebf?w=800",
    description:
      "Flexible and comfortable shoes for active kids.",
    productCollection: "Kids",
  },
];

export async function POST(request: NextRequest) {
  try {
    if (process.env.NODE_ENV !== "development") {
      return NextResponse.json(
        {
          success: false,
          message:
            "This route is only available in development.",
        },
        {
          status: 403,
          headers: NO_STORE_HEADERS,
        }
      );
    }

    const origin = request.headers.get("origin");

    if (!origin || origin !== request.nextUrl.origin) {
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
    const auth = await requireAdmin(token);

    if (auth.response) {
      return NextResponse.json(
        {
          success: false,
          message: "Admin authentication required.",
        },
        {
          status: auth.response.status,
          headers: NO_STORE_HEADERS,
        }
      );
    }

    await connectDB();

    const existingProducts =
      await Product.countDocuments();

    if (existingProducts > 0) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Products already exist in the database.",
        },
        {
          status: 409,
          headers: NO_STORE_HEADERS,
        }
      );
    }

    await Product.insertMany(products);

    return NextResponse.json(
      {
        success: true,
        message:
          "Products successfully added to MongoDB!",
        count: products.length,
      },
      {
        status: 201,
        headers: NO_STORE_HEADERS,
      }
    );
  } catch (error) {
    console.error("Product seeding error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to add products to database.",
      },
      {
        status: 500,
        headers: NO_STORE_HEADERS,
      }
    );
  }
}